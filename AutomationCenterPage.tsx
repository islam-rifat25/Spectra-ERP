import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    AddCircleOutlineRounded,
    AutoAwesomeRounded,
    CheckCircleRounded,
    DeleteOutlineRounded,
    EditRounded,
    ErrorOutlineRounded,
    PlayArrowRounded,
    RefreshRounded,
    ScheduleRounded,
    SettingsSuggestRounded,
    SpeedRounded,
    TimelineRounded,
} from "@mui/icons-material";

import {
    Alert,
    Box,
    Button,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    FormControlLabel,
    MenuItem,
    Stack,
    Switch,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from "@mui/material";

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import "../../styles/dashboard.css";

/* ============================================================
   SPECTRA AUTOMATION CENTER LIVE V1
============================================================ */


type ViewMode =
    | "Overview"
    | "Pipeline"
    | "Templates"
    | "Monitoring";


interface AutomationSummary {
    totalRules: number;
    activeAutomations: number;
    scheduledJobs: number;
    successRate: number;
    averageDurationMs: number;
    executions7d: number;
    queuePending: number;
    queueRunning: number;
    queueFailed: number;
}


interface AutomationRule {
    id: number;
    name: string;
    description: string;
    trigger_type:
        | "manual"
        | "schedule";
    schedule_minutes: number;
    action_type:
        | "automation_event"
        | "audit_log";
    action_payload: string;
    is_enabled: number;
    last_run_at:
        string | null;
    next_run_at:
        string | null;
    run_count: number;
    success_count: number;
    failure_count: number;
    created_at: string;
    updated_at: string;
}


interface AutomationTemplate {
    id: string;
    name: string;
    description: string;
    category: string;
    triggerType:
        | "manual"
        | "schedule";
    scheduleMinutes: number;
    actionType:
        | "automation_event"
        | "audit_log";
    actionMessage: string;
}


interface ExecutionRow {
    id: number;
    rule_name: string;
    trigger_source: string;
    status:
        | "success"
        | "failed";
    message: string;
    duration_ms: number;
    started_at: string;
    finished_at: string;
}


interface QueueRow {
    id: number;
    rule_id: number;
    rule_name?: string;
    trigger_source: string;
    status: string;
    scheduled_for: string;
    error_message:
        string | null;
    created_at: string;
    started_at:
        string | null;
    finished_at:
        string | null;
}


interface EventRow {
    id: number;
    title: string;
    message: string;
    created_at: string;
}


interface RuleForm {
    name: string;
    description: string;
    triggerType:
        | "manual"
        | "schedule";
    scheduleMinutes: string;
    actionType:
        | "automation_event"
        | "audit_log";
    actionMessage: string;
    enabled: boolean;
}


const emptySummary:
    AutomationSummary = {
        totalRules: 0,
        activeAutomations: 0,
        scheduledJobs: 0,
        successRate: 0,
        averageDurationMs: 0,
        executions7d: 0,
        queuePending: 0,
        queueRunning: 0,
        queueFailed: 0,
    };


const emptyForm:
    RuleForm = {
        name: "",
        description: "",
        triggerType: "manual",
        scheduleMinutes: "60",
        actionType: "automation_event",
        actionMessage: "",
        enabled: true,
    };


const shellSx = {
    border:
        "1px solid rgba(148,163,184,.15)",
    borderRadius:
        "16px",
    background:
        "linear-gradient(145deg, rgba(14,22,34,.97) 0%, rgba(7,14,24,.985) 100%)",
    boxShadow:
        "0 18px 44px rgba(0,0,0,.20)",
};


const fieldSx = {
    "& .MuiOutlinedInput-root": {
        color:
            "#f8fafc",
        background:
            "#0b1420",
        borderRadius:
            "10px",

        "& fieldset": {
            borderColor:
                "rgba(148,163,184,.22)",
        },

        "&:hover fieldset": {
            borderColor:
                "rgba(255,122,18,.48)",
        },

        "&.Mui-focused fieldset": {
            borderColor:
                "#ff7a12",
        },
    },

    "& .MuiInputLabel-root": {
        color:
            "#94a3b8",
    },

    "& .MuiInputLabel-root.Mui-focused": {
        color:
            "#ff9a4d",
    },
};


function automationApi(): any {

    return (
        window as any
    ).api?.automation;
}


function parseActionMessage(
    rule:
        AutomationRule
): string {

    try {

        const parsed =
            JSON.parse(
                rule.action_payload
                || "{}"
            );

        return String(
            parsed?.message
            || ""
        );
    }
    catch {
        return "";
    }
}


function formatDate(
    value:
        string | null | undefined
): string {

    if (!value) {
        return "-";
    }

    const normalized =
        value.includes("T")
            ? value
            : value.replace(
                " ",
                "T"
            ) + "Z";

    const date =
        new Date(
            normalized
        );

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return value;
    }

    return date
        .toLocaleString();
}


export default function AutomationCenterPage() {

    const [
        viewMode,
        setViewMode,
    ] =
        useState<ViewMode>(
            "Overview"
        );

    const [
        summary,
        setSummary,
    ] =
        useState<AutomationSummary>(
            emptySummary
        );

    const [
        rules,
        setRules,
    ] =
        useState<AutomationRule[]>(
            []
        );

    const [
        executions,
        setExecutions,
    ] =
        useState<ExecutionRow[]>(
            []
        );

    const [
        queue,
        setQueue,
    ] =
        useState<QueueRow[]>(
            []
        );

    const [
        events,
        setEvents,
    ] =
        useState<EventRow[]>(
            []
        );

    const [
        templates,
        setTemplates,
    ] =
        useState<AutomationTemplate[]>(
            []
        );

    const [
        loading,
        setLoading,
    ] =
        useState(false);

    const [
        busyRule,
        setBusyRule,
    ] =
        useState<number | null>(
            null
        );

    const [
        error,
        setError,
    ] =
        useState("");

    const [
        notice,
        setNotice,
    ] =
        useState("");

    const [
        editorOpen,
        setEditorOpen,
    ] =
        useState(false);

    const [
        editingRule,
        setEditingRule,
    ] =
        useState<AutomationRule | null>(
            null
        );

    const [
        form,
        setForm,
    ] =
        useState<RuleForm>(
            emptyForm
        );


    const refresh =
        useCallback(
            async () => {

                const api =
                    automationApi();

                if (!api) {

                    setError(
                        "Automation API is unavailable. Restart Spectra ERP after installing the Automation Engine."
                    );

                    return;
                }

                setLoading(true);
                setError("");

                try {

                    const [
                        nextSummary,
                        nextRules,
                        nextExecutions,
                        nextQueue,
                        nextEvents,
                        nextTemplates,
                    ] =
                        await Promise.all([
                            api.summary(),
                            api.listRules(),
                            api.listExecutions({
                                limit: 75,
                            }),
                            api.listQueue({
                                limit: 75,
                            }),
                            api.listEvents({
                                limit: 30,
                            }),
                            api.templates(),
                        ]);

                    setSummary(
                        nextSummary
                        || emptySummary
                    );

                    setRules(
                        Array.isArray(
                            nextRules
                        )
                            ? nextRules
                            : []
                    );

                    setExecutions(
                        Array.isArray(
                            nextExecutions
                        )
                            ? nextExecutions
                            : []
                    );

                    setQueue(
                        Array.isArray(
                            nextQueue
                        )
                            ? nextQueue
                            : []
                    );

                    setEvents(
                        Array.isArray(
                            nextEvents
                        )
                            ? nextEvents
                            : []
                    );

                    setTemplates(
                        Array.isArray(
                            nextTemplates
                        )
                            ? nextTemplates
                            : []
                    );
                }
                catch (loadError: any) {

                    setError(
                        String(
                            loadError?.message
                            || loadError
                            || "Unable to load Automation Center."
                        )
                    );
                }
                finally {
                    setLoading(false);
                }
            },
            []
        );


    useEffect(
        () => {

            void refresh();

            const timer =
                window.setInterval(
                    () => {
                        void refresh();
                    },
                    30000
                );

            return () => {
                window.clearInterval(
                    timer
                );
            };
        },
        [
            refresh,
        ]
    );


    const openCreate =
        () => {

            setEditingRule(null);

            setForm({
                ...emptyForm,
            });

            setError("");
            setNotice("");

            setEditorOpen(true);
        };


    const openEdit =
        (
            rule:
                AutomationRule
        ) => {

            setEditingRule(
                rule
            );

            setForm({
                name:
                    rule.name,

                description:
                    rule.description
                    || "",

                triggerType:
                    rule.trigger_type,

                scheduleMinutes:
                    String(
                        rule.schedule_minutes
                        || 60
                    ),

                actionType:
                    rule.action_type,

                actionMessage:
                    parseActionMessage(
                        rule
                    ),

                enabled:
                    rule.is_enabled === 1,
            });

            setError("");
            setNotice("");

            setEditorOpen(true);
        };


    const saveRule =
        async () => {

            const api =
                automationApi();

            if (!api) {
                return;
            }

            if (
                form.name
                    .trim()
                    .length < 2
            ) {

                setError(
                    "Enter an automation name."
                );

                return;
            }

            if (
                form.triggerType ===
                    "schedule"
                &&
                Number(
                    form.scheduleMinutes
                ) <= 0
            ) {

                setError(
                    "Schedule interval must be greater than zero minutes."
                );

                return;
            }

            setLoading(true);
            setError("");
            setNotice("");

            try {

                const payload = {
                    name:
                        form.name.trim(),

                    description:
                        form.description.trim(),

                    triggerType:
                        form.triggerType,

                    scheduleMinutes:
                        Number(
                            form.scheduleMinutes
                        ),

                    actionType:
                        form.actionType,

                    actionMessage:
                        form.actionMessage.trim(),

                    enabled:
                        form.enabled,
                };

                if (editingRule) {

                    await api.updateRule({
                        id:
                            editingRule.id,
                        ...payload,
                    });

                    setNotice(
                        "Automation updated successfully."
                    );
                }
                else {

                    await api.createRule(
                        payload
                    );

                    setNotice(
                        "Automation created successfully."
                    );
                }

                setEditorOpen(false);

                await refresh();
            }
            catch (saveError: any) {

                setError(
                    String(
                        saveError?.message
                        || saveError
                    )
                );
            }
            finally {
                setLoading(false);
            }
        };


    const runRule =
        async (
            rule:
                AutomationRule
        ) => {

            const api =
                automationApi();

            if (!api) {
                return;
            }

            setBusyRule(
                rule.id
            );

            setError("");
            setNotice("");

            try {

                await api.runRule({
                    id:
                        rule.id,
                });

                setNotice(
                    `"${rule.name}" executed successfully.`
                );

                await refresh();
            }
            catch (runError: any) {

                setError(
                    String(
                        runError?.message
                        || runError
                    )
                );
            }
            finally {
                setBusyRule(null);
            }
        };


    const toggleRule =
        async (
            rule:
                AutomationRule
        ) => {

            const api =
                automationApi();

            if (!api) {
                return;
            }

            setBusyRule(
                rule.id
            );

            setError("");

            try {

                await api.toggleRule({
                    id:
                        rule.id,

                    enabled:
                        rule.is_enabled !== 1,
                });

                await refresh();
            }
            catch (toggleError: any) {

                setError(
                    String(
                        toggleError?.message
                        || toggleError
                    )
                );
            }
            finally {
                setBusyRule(null);
            }
        };


    const deleteRule =
        async (
            rule:
                AutomationRule
        ) => {

            if (
                !window.confirm(
                    `Delete automation "${rule.name}"?`
                )
            ) {
                return;
            }

            const api =
                automationApi();

            if (!api) {
                return;
            }

            setBusyRule(
                rule.id
            );

            try {

                await api.deleteRule({
                    id:
                        rule.id,
                });

                setNotice(
                    "Automation deleted."
                );

                await refresh();
            }
            catch (deleteError: any) {

                setError(
                    String(
                        deleteError?.message
                        || deleteError
                    )
                );
            }
            finally {
                setBusyRule(null);
            }
        };


    const useTemplate =
        async (
            template:
                AutomationTemplate
        ) => {

            const api =
                automationApi();

            if (!api) {
                return;
            }

            setLoading(true);
            setError("");

            try {

                await api.useTemplate({
                    templateId:
                        template.id,
                });

                setNotice(
                    `"${template.name}" added to your Automation Pipeline.`
                );

                setViewMode(
                    "Pipeline"
                );

                await refresh();
            }
            catch (templateError: any) {

                setError(
                    String(
                        templateError?.message
                        || templateError
                    )
                );
            }
            finally {
                setLoading(false);
            }
        };


    const processQueue =
        async () => {

            const api =
                automationApi();

            if (!api) {
                return;
            }

            setLoading(true);

            try {

                await api.processQueue();

                setNotice(
                    "Pending automation queue processed."
                );

                await refresh();
            }
            catch (queueError: any) {

                setError(
                    String(
                        queueError?.message
                        || queueError
                    )
                );
            }
            finally {
                setLoading(false);
            }
        };


    const metricCards =
        useMemo(
            () => [
                {
                    label:
                        "Active Automations",

                    value:
                        String(
                            summary.activeAutomations
                        ),

                    note:
                        `${summary.totalRules} total rule(s)`,

                    color:
                        "#ff7a12",

                    icon:
                        <AutoAwesomeRounded />,
                },

                {
                    label:
                        "Scheduled Jobs",

                    value:
                        String(
                            summary.scheduledJobs
                        ),

                    note:
                        `${summary.queuePending} pending queue item(s)`,

                    color:
                        "#60a5fa",

                    icon:
                        <ScheduleRounded />,
                },

                {
                    label:
                        "Success Rate",

                    value:
                        `${summary.successRate.toFixed(1)}%`,

                    note:
                        `${summary.executions7d} execution(s) in 7 days`,

                    color:
                        "#34d399",

                    icon:
                        <CheckCircleRounded />,
                },

                {
                    label:
                        "Avg. Turnaround",

                    value:
                        summary.averageDurationMs < 1000
                            ? `${summary.averageDurationMs} ms`
                            : `${(
                                summary.averageDurationMs
                                /
                                1000
                            ).toFixed(2)} sec`,

                    note:
                        `${summary.queueFailed} failed queue item(s)`,

                    color:
                        "#a78bfa",

                    icon:
                        <SpeedRounded />,
                },
            ],
            [
                summary,
            ]
        );


    return (
        <DashboardLayout
            sidebar={
                <DashboardSidebar />
            }
            header={
                <DashboardHeader />
            }
        >
            <Box
                sx={{
                    pt: 1,
                    pb: 6,
                    color:
                        "#f8fafc",
                    fontFamily:
                        "var(--spectra-font)",
                }}
            >
                <Stack
                    direction={{
                        xs:
                            "column",
                        lg:
                            "row",
                    }}
                    spacing={2}
                    justifyContent=
                        "space-between"
                    alignItems={{
                        lg:
                            "flex-end",
                    }}
                >
                    <Box>
                        <Typography
                            sx={{
                                color:
                                    "#ff7a12",
                                fontSize:
                                    10,
                                fontWeight:
                                    800,
                                textTransform:
                                    "uppercase",
                                letterSpacing:
                                    ".7px",
                            }}
                        >
                            Business Automation
                        </Typography>

                        <Typography
                            sx={{
                                mt:
                                    .6,
                                fontSize:
                                    30,
                                fontWeight:
                                    800,
                                lineHeight:
                                    1.1,
                            }}
                        >
                            Automation Center
                        </Typography>

                        <Typography
                            sx={{
                                mt:
                                    .8,
                                color:
                                    "#94a3b8",
                                fontSize:
                                    12.5,
                            }}
                        >
                            Live company-scoped automation rules, scheduling, queue processing and execution history.
                        </Typography>
                    </Box>

                    <Stack
                        direction={{
                            xs:
                                "column",
                            sm:
                                "row",
                        }}
                        spacing={1}
                    >
                        <Button
                            variant="contained"
                            startIcon={
                                <AddCircleOutlineRounded />
                            }
                            onClick={
                                openCreate
                            }
                            sx={{
                                color:
                                    "#111827",
                                background:
                                    "#ff7a12",
                                borderRadius:
                                    "10px",
                                fontWeight:
                                    800,
                                textTransform:
                                    "none",

                                "&:hover": {
                                    background:
                                        "#ff8d34",
                                },
                            }}
                        >
                            Create Automation
                        </Button>

                        <Button
                            variant="outlined"
                            startIcon={
                                <SettingsSuggestRounded />
                            }
                            onClick={
                                openCreate
                            }
                            sx={{
                                color:
                                    "#ff9a4d",
                                borderColor:
                                    "rgba(255,122,18,.5)",
                                borderRadius:
                                    "10px",
                                fontWeight:
                                    700,
                                textTransform:
                                    "none",
                            }}
                        >
                            Rule Builder
                        </Button>

                        <Button
                            variant="outlined"
                            startIcon={
                                <TimelineRounded />
                            }
                            onClick={
                                () =>
                                    setViewMode(
                                        "Monitoring"
                                    )
                            }
                            sx={{
                                color:
                                    "#cbd5e1",
                                borderColor:
                                    "rgba(148,163,184,.24)",
                                borderRadius:
                                    "10px",
                                fontWeight:
                                    700,
                                textTransform:
                                    "none",
                            }}
                        >
                            Open Queue
                        </Button>

                        <Button
                            variant="outlined"
                            startIcon={
                                <RefreshRounded />
                            }
                            disabled={
                                loading
                            }
                            onClick={
                                () =>
                                    void refresh()
                            }
                            sx={{
                                color:
                                    "#cbd5e1",
                                borderColor:
                                    "rgba(148,163,184,.24)",
                                borderRadius:
                                    "10px",
                                textTransform:
                                    "none",
                            }}
                        >
                            Refresh
                        </Button>
                    </Stack>
                </Stack>


                {error && (
                    <Alert
                        severity="error"
                        sx={{
                            mt: 2,
                            borderRadius:
                                "12px",
                        }}
                    >
                        {error}
                    </Alert>
                )}


                {notice && (
                    <Alert
                        severity="success"
                        onClose={
                            () =>
                                setNotice("")
                        }
                        sx={{
                            mt: 2,
                            borderRadius:
                                "12px",
                        }}
                    >
                        {notice}
                    </Alert>
                )}


                <Box
                    sx={{
                        ...shellSx,
                        mt: 2.2,
                        p: 2,
                    }}
                >
                    <Stack
                        direction={{
                            xs:
                                "column",
                            md:
                                "row",
                        }}
                        spacing={1.2}
                        justifyContent=
                            "space-between"
                        alignItems={{
                            md:
                                "center",
                        }}
                    >
                        <Box>
                            <Stack
                                direction="row"
                                spacing={1}
                                sx={{
                                    flexWrap:
                                        "wrap",
                                }}
                            >
                                <Chip
                                    label="Engine Online"
                                    size="small"
                                    sx={{
                                        color:
                                            "#34d399",
                                        background:
                                            "rgba(52,211,153,.12)",
                                        fontWeight:
                                            700,
                                    }}
                                />

                                <Chip
                                    label="Company Isolated"
                                    size="small"
                                    sx={{
                                        color:
                                            "#93c5fd",
                                        background:
                                            "rgba(96,165,250,.12)",
                                        fontWeight:
                                            700,
                                    }}
                                />

                                <Chip
                                    label="30 Sec Scheduler"
                                    size="small"
                                    sx={{
                                        color:
                                            "#ff9a4d",
                                        background:
                                            "rgba(255,122,18,.12)",
                                        fontWeight:
                                            700,
                                    }}
                                />
                            </Stack>

                            <Typography
                                sx={{
                                    mt:
                                        1.4,
                                    fontSize:
                                        18,
                                    fontWeight:
                                        800,
                                }}
                            >
                                Automation engine is now using real SQLite data
                            </Typography>

                            <Typography
                                sx={{
                                    mt:
                                        .6,
                                    color:
                                        "#94a3b8",
                                    fontSize:
                                        12.5,
                                    lineHeight:
                                        1.65,
                                }}
                            >
                                Rules and execution history belong only to the currently active company database.
                            </Typography>
                        </Box>

                        <Chip
                            label={
                                loading
                                    ? "Refreshing..."
                                    : `${summary.queuePending} Pending`
                            }
                            sx={{
                                color:
                                    summary.queuePending > 0
                                        ? "#fbbf24"
                                        : "#34d399",
                                background:
                                    "rgba(255,255,255,.04)",
                                fontWeight:
                                    800,
                            }}
                        />
                    </Stack>
                </Box>


                <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                        mt: 2,
                        flexWrap:
                            "wrap",
                        rowGap: 1,
                    }}
                >
                    {(
                        [
                            "Overview",
                            "Pipeline",
                            "Templates",
                            "Monitoring",
                        ] as ViewMode[]
                    ).map(
                        (
                            item
                        ) => (
                            <Button
                                key={
                                    item
                                }
                                size="small"
                                onClick={
                                    () =>
                                        setViewMode(
                                            item
                                        )
                                }
                                sx={{
                                    px:
                                        2,
                                    borderRadius:
                                        "10px",
                                    textTransform:
                                        "none",
                                    fontWeight:
                                        800,

                                    color:
                                        viewMode === item
                                            ? "#111827"
                                            : "#cbd5e1",

                                    background:
                                        viewMode === item
                                            ? "#ff7a12"
                                            : "rgba(255,255,255,.025)",

                                    border:
                                        viewMode === item
                                            ? "1px solid #ff7a12"
                                            : "1px solid rgba(148,163,184,.18)",

                                    "&:hover": {
                                        background:
                                            viewMode === item
                                                ? "#ff8d34"
                                                : "rgba(255,255,255,.055)",
                                    },
                                }}
                            >
                                {item}
                            </Button>
                        )
                    )}
                </Stack>


                <Box
                    sx={{
                        mt: 1.6,
                        display:
                            "grid",
                        gridTemplateColumns: {
                            xs:
                                "1fr",
                            sm:
                                "repeat(2, 1fr)",
                            xl:
                                "repeat(4, 1fr)",
                        },
                        gap:
                            1.4,
                    }}
                >
                    {metricCards.map(
                        (
                            metric
                        ) => (
                            <Box
                                key={
                                    metric.label
                                }
                                sx={{
                                    ...shellSx,
                                    p:
                                        1.7,
                                }}
                            >
                                <Stack
                                    direction="row"
                                    justifyContent=
                                        "space-between"
                                    alignItems=
                                        "center"
                                >
                                    <Box
                                        sx={{
                                            width:
                                                38,
                                            height:
                                                38,
                                            display:
                                                "grid",
                                            placeItems:
                                                "center",
                                            borderRadius:
                                                "11px",
                                            color:
                                                metric.color,
                                            background:
                                                `${metric.color}17`,
                                            border:
                                                `1px solid ${metric.color}30`,
                                        }}
                                    >
                                        {metric.icon}
                                    </Box>

                                    <Chip
                                        label="Live"
                                        size="small"
                                        sx={{
                                            color:
                                                "#94a3b8",
                                            background:
                                                "rgba(255,255,255,.04)",
                                            fontWeight:
                                                700,
                                        }}
                                    />
                                </Stack>

                                <Typography
                                    sx={{
                                        mt:
                                            1.2,
                                        color:
                                            "#94a3b8",
                                        fontSize:
                                            12,
                                    }}
                                >
                                    {metric.label}
                                </Typography>

                                <Typography
                                    sx={{
                                        mt:
                                            .25,
                                        fontSize:
                                            24,
                                        fontWeight:
                                            800,
                                    }}
                                >
                                    {metric.value}
                                </Typography>

                                <Typography
                                    sx={{
                                        mt:
                                            .35,
                                        color:
                                            "#8ea0b4",
                                        fontSize:
                                            11.5,
                                    }}
                                >
                                    {metric.note}
                                </Typography>
                            </Box>
                        )
                    )}
                </Box>


                {
                    viewMode ===
                    "Overview"
                    &&
                    (
                        <Box
                            sx={{
                                mt: 1.6,
                                display:
                                    "grid",
                                gridTemplateColumns: {
                                    xs:
                                        "1fr",
                                    xl:
                                        "1.15fr .85fr",
                                },
                                gap:
                                    1.5,
                            }}
                        >
                            <Box
                                sx={{
                                    ...shellSx,
                                    p:
                                        2,
                                }}
                            >
                                <Typography
                                    sx={{
                                        fontSize:
                                            17,
                                        fontWeight:
                                            800,
                                    }}
                                >
                                    Recent Automation Events
                                </Typography>

                                <Typography
                                    sx={{
                                        mt:
                                            .4,
                                        color:
                                            "#94a3b8",
                                        fontSize:
                                            12,
                                    }}
                                >
                                    Events created by actual automation executions.
                                </Typography>

                                <Stack
                                    spacing={1}
                                    sx={{
                                        mt:
                                            1.5,
                                    }}
                                >
                                    {
                                        events.length === 0
                                        &&
                                        (
                                            <Typography
                                                sx={{
                                                    py:
                                                        3,
                                                    color:
                                                        "#7f90a4",
                                                    textAlign:
                                                        "center",
                                                    fontSize:
                                                        12.5,
                                                }}
                                            >
                                                No automation events yet. Create or run an automation to generate one.
                                            </Typography>
                                        )
                                    }

                                    {
                                        events
                                        .slice(
                                            0,
                                            8
                                        )
                                        .map(
                                            (
                                                event
                                            ) => (
                                                <Box
                                                    key={
                                                        event.id
                                                    }
                                                    sx={{
                                                        p:
                                                            1.3,
                                                        borderRadius:
                                                            "12px",
                                                        border:
                                                            "1px solid rgba(148,163,184,.12)",
                                                        background:
                                                            "rgba(255,255,255,.018)",
                                                    }}
                                                >
                                                    <Stack
                                                        direction="row"
                                                        spacing={1}
                                                        justifyContent=
                                                            "space-between"
                                                    >
                                                        <Typography
                                                            sx={{
                                                                fontSize:
                                                                    13,
                                                                fontWeight:
                                                                    750,
                                                            }}
                                                        >
                                                            {event.title}
                                                        </Typography>

                                                        <Typography
                                                            sx={{
                                                                color:
                                                                    "#788a9e",
                                                                fontSize:
                                                                    10.5,
                                                                flexShrink:
                                                                    0,
                                                            }}
                                                        >
                                                            {
                                                                formatDate(
                                                                    event.created_at
                                                                )
                                                            }
                                                        </Typography>
                                                    </Stack>

                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                .55,
                                                            color:
                                                                "#9caebe",
                                                            fontSize:
                                                                11.8,
                                                            lineHeight:
                                                                1.6,
                                                        }}
                                                    >
                                                        {event.message}
                                                    </Typography>
                                                </Box>
                                            )
                                        )
                                    }
                                </Stack>
                            </Box>


                            <Box
                                sx={{
                                    ...shellSx,
                                    p:
                                        2,
                                }}
                            >
                                <Typography
                                    sx={{
                                        fontSize:
                                            17,
                                        fontWeight:
                                            800,
                                    }}
                                >
                                    Engine Health
                                </Typography>

                                <Stack
                                    spacing={1.2}
                                    sx={{
                                        mt:
                                            1.5,
                                    }}
                                >
                                    <Box
                                        sx={{
                                            p:
                                                1.4,
                                            borderRadius:
                                                "12px",
                                            border:
                                                "1px solid rgba(52,211,153,.18)",
                                            background:
                                                "rgba(52,211,153,.05)",
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                color:
                                                    "#34d399",
                                                fontSize:
                                                    12,
                                                fontWeight:
                                                    800,
                                            }}
                                        >
                                            Scheduler Running
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    .4,
                                                color:
                                                    "#a7b7c8",
                                                fontSize:
                                                    11.7,
                                            }}
                                        >
                                            Due scheduled rules are checked every 30 seconds.
                                        </Typography>
                                    </Box>

                                    <Box
                                        sx={{
                                            p:
                                                1.4,
                                            borderRadius:
                                                "12px",
                                            border:
                                                "1px solid rgba(96,165,250,.18)",
                                            background:
                                                "rgba(96,165,250,.05)",
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                color:
                                                    "#60a5fa",
                                                fontSize:
                                                    12,
                                                fontWeight:
                                                    800,
                                            }}
                                        >
                                            Queue
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    .4,
                                                color:
                                                    "#a7b7c8",
                                                fontSize:
                                                    11.7,
                                            }}
                                        >
                                            {summary.queuePending} pending, {summary.queueRunning} running, {summary.queueFailed} failed.
                                        </Typography>
                                    </Box>

                                    <Box
                                        sx={{
                                            p:
                                                1.4,
                                            borderRadius:
                                                "12px",
                                            border:
                                                "1px solid rgba(255,122,18,.18)",
                                            background:
                                                "rgba(255,122,18,.05)",
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                color:
                                                    "#ff9a4d",
                                                fontSize:
                                                    12,
                                                fontWeight:
                                                    800,
                                            }}
                                        >
                                            Company Isolation
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    .4,
                                                color:
                                                    "#a7b7c8",
                                                fontSize:
                                                    11.7,
                                            }}
                                        >
                                            Automation rules are stored inside the active company's dedicated SQLite database.
                                        </Typography>
                                    </Box>
                                </Stack>
                            </Box>
                        </Box>
                    )
                }


                {
                    viewMode ===
                    "Pipeline"
                    &&
                    (
                        <Box
                            sx={{
                                ...shellSx,
                                mt:
                                    1.6,
                                p:
                                    2,
                            }}
                        >
                            <Stack
                                direction={{
                                    xs:
                                        "column",
                                    sm:
                                        "row",
                                }}
                                spacing={1}
                                justifyContent=
                                    "space-between"
                                alignItems={{
                                    sm:
                                        "center",
                                }}
                            >
                                <Box>
                                    <Typography
                                        sx={{
                                            fontSize:
                                                17,
                                            fontWeight:
                                                800,
                                        }}
                                    >
                                        Automation Pipeline
                                    </Typography>

                                    <Typography
                                        sx={{
                                            mt:
                                                .35,
                                            color:
                                                "#94a3b8",
                                            fontSize:
                                                12,
                                        }}
                                    >
                                        These are real persisted automation rules.
                                    </Typography>
                                </Box>

                                <Button
                                    variant="contained"
                                    startIcon={
                                        <AddCircleOutlineRounded />
                                    }
                                    onClick={
                                        openCreate
                                    }
                                    sx={{
                                        color:
                                            "#111827",
                                        background:
                                            "#ff7a12",
                                        borderRadius:
                                            "10px",
                                        textTransform:
                                            "none",
                                        fontWeight:
                                            800,
                                    }}
                                >
                                    Add Rule
                                </Button>
                            </Stack>


                            {
                                rules.length === 0
                                &&
                                (
                                    <Box
                                        sx={{
                                            py:
                                                6,
                                            textAlign:
                                                "center",
                                        }}
                                    >
                                        <AutoAwesomeRounded
                                            sx={{
                                                color:
                                                    "#ff7a12",
                                                fontSize:
                                                    40,
                                            }}
                                        />

                                        <Typography
                                            sx={{
                                                mt:
                                                    1,
                                                fontWeight:
                                                    800,
                                            }}
                                        >
                                            No automations yet
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    .6,
                                                color:
                                                    "#94a3b8",
                                                fontSize:
                                                    12,
                                            }}
                                        >
                                            Create one manually or install a template.
                                        </Typography>
                                    </Box>
                                )
                            }


                            <Box
                                sx={{
                                    mt:
                                        1.6,
                                    display:
                                        "grid",
                                    gridTemplateColumns: {
                                        xs:
                                            "1fr",
                                        lg:
                                            "repeat(2, 1fr)",
                                    },
                                    gap:
                                        1.3,
                                }}
                            >
                                {
                                    rules.map(
                                        (
                                            rule
                                        ) => (
                                            <Box
                                                key={
                                                    rule.id
                                                }
                                                sx={{
                                                    p:
                                                        1.6,
                                                    borderRadius:
                                                        "14px",
                                                    border:
                                                        rule.is_enabled
                                                            ? "1px solid rgba(52,211,153,.22)"
                                                            : "1px solid rgba(148,163,184,.14)",
                                                    background:
                                                        "rgba(255,255,255,.02)",
                                                }}
                                            >
                                                <Stack
                                                    direction="row"
                                                    spacing={1}
                                                    justifyContent=
                                                        "space-between"
                                                    alignItems=
                                                        "flex-start"
                                                >
                                                    <Box
                                                        sx={{
                                                            minWidth:
                                                                0,
                                                        }}
                                                    >
                                                        <Typography
                                                            sx={{
                                                                fontSize:
                                                                    14.5,
                                                                fontWeight:
                                                                    800,
                                                            }}
                                                        >
                                                            {rule.name}
                                                        </Typography>

                                                        <Typography
                                                            sx={{
                                                                mt:
                                                                    .55,
                                                                color:
                                                                    "#94a3b8",
                                                                fontSize:
                                                                    11.7,
                                                                lineHeight:
                                                                    1.6,
                                                            }}
                                                        >
                                                            {
                                                                rule.description
                                                                ||
                                                                "No description"
                                                            }
                                                        </Typography>
                                                    </Box>

                                                    <Chip
                                                        label={
                                                            rule.is_enabled
                                                                ? "Active"
                                                                : "Disabled"
                                                        }
                                                        size="small"
                                                        sx={{
                                                            color:
                                                                rule.is_enabled
                                                                    ? "#34d399"
                                                                    : "#94a3b8",

                                                            background:
                                                                rule.is_enabled
                                                                    ? "rgba(52,211,153,.1)"
                                                                    : "rgba(148,163,184,.08)",

                                                            fontWeight:
                                                                700,
                                                        }}
                                                    />
                                                </Stack>


                                                <Stack
                                                    direction="row"
                                                    spacing={.8}
                                                    sx={{
                                                        mt:
                                                            1.3,
                                                        flexWrap:
                                                            "wrap",
                                                        rowGap:
                                                            .8,
                                                    }}
                                                >
                                                    <Chip
                                                        label={
                                                            rule.trigger_type ===
                                                            "schedule"
                                                                ? `Every ${rule.schedule_minutes} min`
                                                                : "Manual Trigger"
                                                        }
                                                        size="small"
                                                        sx={{
                                                            color:
                                                                "#93c5fd",
                                                            background:
                                                                "rgba(96,165,250,.09)",
                                                        }}
                                                    />

                                                    <Chip
                                                        label={
                                                            rule.action_type ===
                                                            "automation_event"
                                                                ? "Automation Event"
                                                                : "Audit Log"
                                                        }
                                                        size="small"
                                                        sx={{
                                                            color:
                                                                "#ff9a4d",
                                                            background:
                                                                "rgba(255,122,18,.09)",
                                                        }}
                                                    />

                                                    <Chip
                                                        label={
                                                            `${rule.success_count}/${rule.run_count} successful`
                                                        }
                                                        size="small"
                                                        sx={{
                                                            color:
                                                                "#a7b7c8",
                                                            background:
                                                                "rgba(255,255,255,.035)",
                                                        }}
                                                    />
                                                </Stack>


                                                <Typography
                                                    sx={{
                                                        mt:
                                                            1.2,
                                                        color:
                                                            "#77899c",
                                                        fontSize:
                                                            10.8,
                                                    }}
                                                >
                                                    Last run: {
                                                        formatDate(
                                                            rule.last_run_at
                                                        )
                                                    }
                                                    {
                                                        rule.trigger_type ===
                                                            "schedule"
                                                        &&
                                                        <>
                                                            {" • "}Next: {
                                                                formatDate(
                                                                    rule.next_run_at
                                                                )
                                                            }
                                                        </>
                                                    }
                                                </Typography>


                                                <Stack
                                                    direction="row"
                                                    spacing={.8}
                                                    sx={{
                                                        mt:
                                                            1.4,
                                                        flexWrap:
                                                            "wrap",
                                                        rowGap:
                                                            .8,
                                                    }}
                                                >
                                                    <Button
                                                        size="small"
                                                        variant="contained"
                                                        startIcon={
                                                            <PlayArrowRounded />
                                                        }
                                                        disabled={
                                                            busyRule ===
                                                            rule.id
                                                        }
                                                        onClick={
                                                            () =>
                                                                void runRule(
                                                                    rule
                                                                )
                                                        }
                                                        sx={{
                                                            color:
                                                                "#111827",
                                                            background:
                                                                "#ff7a12",
                                                            borderRadius:
                                                                "9px",
                                                            textTransform:
                                                                "none",
                                                            fontWeight:
                                                                800,
                                                        }}
                                                    >
                                                        Run Now
                                                    </Button>

                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        startIcon={
                                                            <EditRounded />
                                                        }
                                                        onClick={
                                                            () =>
                                                                openEdit(
                                                                    rule
                                                                )
                                                        }
                                                        sx={{
                                                            color:
                                                                "#cbd5e1",
                                                            borderColor:
                                                                "rgba(148,163,184,.22)",
                                                            borderRadius:
                                                                "9px",
                                                            textTransform:
                                                                "none",
                                                        }}
                                                    >
                                                        Configure
                                                    </Button>

                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        onClick={
                                                            () =>
                                                                void toggleRule(
                                                                    rule
                                                                )
                                                        }
                                                        disabled={
                                                            busyRule ===
                                                            rule.id
                                                        }
                                                        sx={{
                                                            color:
                                                                rule.is_enabled
                                                                    ? "#fbbf24"
                                                                    : "#34d399",
                                                            borderColor:
                                                                "rgba(148,163,184,.2)",
                                                            borderRadius:
                                                                "9px",
                                                            textTransform:
                                                                "none",
                                                        }}
                                                    >
                                                        {
                                                            rule.is_enabled
                                                                ? "Disable"
                                                                : "Enable"
                                                        }
                                                    </Button>

                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        startIcon={
                                                            <DeleteOutlineRounded />
                                                        }
                                                        onClick={
                                                            () =>
                                                                void deleteRule(
                                                                    rule
                                                                )
                                                        }
                                                        disabled={
                                                            busyRule ===
                                                            rule.id
                                                        }
                                                        sx={{
                                                            color:
                                                                "#fb7185",
                                                            borderColor:
                                                                "rgba(251,113,133,.22)",
                                                            borderRadius:
                                                                "9px",
                                                            textTransform:
                                                                "none",
                                                        }}
                                                    >
                                                        Delete
                                                    </Button>
                                                </Stack>
                                            </Box>
                                        )
                                    )
                                }
                            </Box>
                        </Box>
                    )
                }


                {
                    viewMode ===
                    "Templates"
                    &&
                    (
                        <Box
                            sx={{
                                ...shellSx,
                                mt:
                                    1.6,
                                p:
                                    2,
                            }}
                        >
                            <Typography
                                sx={{
                                    fontSize:
                                        17,
                                    fontWeight:
                                        800,
                                }}
                            >
                                Template Library
                            </Typography>

                            <Typography
                                sx={{
                                    mt:
                                        .4,
                                    color:
                                        "#94a3b8",
                                    fontSize:
                                        12,
                                }}
                            >
                                Selecting a template creates a real automation rule in the active company database.
                            </Typography>

                            <Box
                                sx={{
                                    mt:
                                        1.5,
                                    display:
                                        "grid",
                                    gridTemplateColumns: {
                                        xs:
                                            "1fr",
                                        md:
                                            "repeat(2, 1fr)",
                                    },
                                    gap:
                                        1.3,
                                }}
                            >
                                {
                                    templates.map(
                                        (
                                            template
                                        ) => (
                                            <Box
                                                key={
                                                    template.id
                                                }
                                                sx={{
                                                    p:
                                                        1.6,
                                                    borderRadius:
                                                        "14px",
                                                    border:
                                                        "1px solid rgba(148,163,184,.14)",
                                                    background:
                                                        "rgba(255,255,255,.02)",
                                                }}
                                            >
                                                <Chip
                                                    label={
                                                        template.category
                                                    }
                                                    size="small"
                                                    sx={{
                                                        color:
                                                            "#93c5fd",
                                                        background:
                                                            "rgba(96,165,250,.1)",
                                                    }}
                                                />

                                                <Typography
                                                    sx={{
                                                        mt:
                                                            1.2,
                                                        fontSize:
                                                            14.5,
                                                        fontWeight:
                                                            800,
                                                    }}
                                                >
                                                    {template.name}
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        mt:
                                                            .6,
                                                        color:
                                                            "#94a3b8",
                                                        fontSize:
                                                            11.7,
                                                        lineHeight:
                                                            1.65,
                                                    }}
                                                >
                                                    {template.description}
                                                </Typography>

                                                <Stack
                                                    direction="row"
                                                    spacing={.7}
                                                    sx={{
                                                        mt:
                                                            1.1,
                                                        flexWrap:
                                                            "wrap",
                                                    }}
                                                >
                                                    <Chip
                                                        size="small"
                                                        label={
                                                            template.triggerType ===
                                                            "schedule"
                                                                ? `Every ${template.scheduleMinutes} min`
                                                                : "Manual"
                                                        }
                                                    />

                                                    <Chip
                                                        size="small"
                                                        label={
                                                            template.actionType ===
                                                            "automation_event"
                                                                ? "Event"
                                                                : "Audit"
                                                        }
                                                    />
                                                </Stack>

                                                <Button
                                                    variant="contained"
                                                    size="small"
                                                    onClick={
                                                        () =>
                                                            void useTemplate(
                                                                template
                                                            )
                                                    }
                                                    sx={{
                                                        mt:
                                                            1.3,
                                                        color:
                                                            "#111827",
                                                        background:
                                                            "#ff7a12",
                                                        borderRadius:
                                                            "9px",
                                                        fontWeight:
                                                            800,
                                                        textTransform:
                                                            "none",
                                                    }}
                                                >
                                                    Use Template
                                                </Button>
                                            </Box>
                                        )
                                    )
                                }
                            </Box>
                        </Box>
                    )
                }


                {
                    viewMode ===
                    "Monitoring"
                    &&
                    (
                        <Stack
                            spacing={1.5}
                            sx={{
                                mt:
                                    1.6,
                            }}
                        >
                            <Box
                                sx={{
                                    ...shellSx,
                                    p:
                                        2,
                                }}
                            >
                                <Stack
                                    direction={{
                                        xs:
                                            "column",
                                        sm:
                                            "row",
                                    }}
                                    spacing={1}
                                    justifyContent=
                                        "space-between"
                                    alignItems={{
                                        sm:
                                            "center",
                                    }}
                                >
                                    <Box>
                                        <Typography
                                            sx={{
                                                fontSize:
                                                    17,
                                                fontWeight:
                                                    800,
                                            }}
                                        >
                                            Execution Queue
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    .35,
                                                color:
                                                    "#94a3b8",
                                                fontSize:
                                                    12,
                                            }}
                                        >
                                            Real pending, running, successful and failed jobs.
                                        </Typography>
                                    </Box>

                                    <Button
                                        size="small"
                                        variant="outlined"
                                        startIcon={
                                            <PlayArrowRounded />
                                        }
                                        onClick={
                                            () =>
                                                void processQueue()
                                        }
                                        sx={{
                                            color:
                                                "#ff9a4d",
                                            borderColor:
                                                "rgba(255,122,18,.4)",
                                            borderRadius:
                                                "9px",
                                            textTransform:
                                                "none",
                                        }}
                                    >
                                        Process Pending
                                    </Button>
                                </Stack>

                                <TableContainer
                                    sx={{
                                        mt:
                                            1.4,
                                    }}
                                >
                                    <Table
                                        size="small"
                                    >
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>
                                                    ID
                                                </TableCell>
                                                <TableCell>
                                                    Automation
                                                </TableCell>
                                                <TableCell>
                                                    Trigger
                                                </TableCell>
                                                <TableCell>
                                                    Status
                                                </TableCell>
                                                <TableCell>
                                                    Created
                                                </TableCell>
                                                <TableCell>
                                                    Error
                                                </TableCell>
                                            </TableRow>
                                        </TableHead>

                                        <TableBody>
                                            {
                                                queue.length === 0
                                                &&
                                                (
                                                    <TableRow>
                                                        <TableCell
                                                            colSpan={
                                                                6
                                                            }
                                                            align="center"
                                                            sx={{
                                                                py:
                                                                    4,
                                                                color:
                                                                    "#7f90a4",
                                                            }}
                                                        >
                                                            Queue is empty.
                                                        </TableCell>
                                                    </TableRow>
                                                )
                                            }

                                            {
                                                queue.map(
                                                    (
                                                        row
                                                    ) => (
                                                        <TableRow
                                                            key={
                                                                row.id
                                                            }
                                                        >
                                                            <TableCell>
                                                                {row.id}
                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    row.rule_name
                                                                    ||
                                                                    `Rule #${row.rule_id}`
                                                                }
                                                            </TableCell>

                                                            <TableCell>
                                                                {row.trigger_source}
                                                            </TableCell>

                                                            <TableCell>
                                                                <Chip
                                                                    size="small"
                                                                    label={
                                                                        row.status
                                                                    }
                                                                    sx={{
                                                                        color:
                                                                            row.status ===
                                                                            "success"
                                                                                ? "#34d399"
                                                                                : row.status ===
                                                                                "failed"
                                                                                    ? "#fb7185"
                                                                                    : "#fbbf24",

                                                                        background:
                                                                            "rgba(255,255,255,.04)",
                                                                    }}
                                                                />
                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    formatDate(
                                                                        row.created_at
                                                                    )
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                sx={{
                                                                    color:
                                                                        "#fb7185",
                                                                }}
                                                            >
                                                                {
                                                                    row.error_message
                                                                    || "-"
                                                                }
                                                            </TableCell>
                                                        </TableRow>
                                                    )
                                                )
                                            }
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </Box>


                            <Box
                                sx={{
                                    ...shellSx,
                                    p:
                                        2,
                                }}
                            >
                                <Typography
                                    sx={{
                                        fontSize:
                                            17,
                                        fontWeight:
                                            800,
                                    }}
                                >
                                    Execution History
                                </Typography>

                                <Typography
                                    sx={{
                                        mt:
                                            .35,
                                        color:
                                            "#94a3b8",
                                        fontSize:
                                            12,
                                    }}
                                >
                                    Successful and failed executions are permanently recorded.
                                </Typography>

                                <TableContainer
                                    sx={{
                                        mt:
                                            1.4,
                                    }}
                                >
                                    <Table
                                        size="small"
                                    >
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>
                                                    Automation
                                                </TableCell>
                                                <TableCell>
                                                    Source
                                                </TableCell>
                                                <TableCell>
                                                    Status
                                                </TableCell>
                                                <TableCell>
                                                    Message
                                                </TableCell>
                                                <TableCell>
                                                    Duration
                                                </TableCell>
                                                <TableCell>
                                                    Finished
                                                </TableCell>
                                            </TableRow>
                                        </TableHead>

                                        <TableBody>
                                            {
                                                executions.length === 0
                                                &&
                                                (
                                                    <TableRow>
                                                        <TableCell
                                                            colSpan={
                                                                6
                                                            }
                                                            align="center"
                                                            sx={{
                                                                py:
                                                                    4,
                                                                color:
                                                                    "#7f90a4",
                                                            }}
                                                        >
                                                            No executions yet.
                                                        </TableCell>
                                                    </TableRow>
                                                )
                                            }

                                            {
                                                executions.map(
                                                    (
                                                        row
                                                    ) => (
                                                        <TableRow
                                                            key={
                                                                row.id
                                                            }
                                                        >
                                                            <TableCell>
                                                                {row.rule_name}
                                                            </TableCell>

                                                            <TableCell>
                                                                {row.trigger_source}
                                                            </TableCell>

                                                            <TableCell>
                                                                <Stack
                                                                    direction="row"
                                                                    spacing={.6}
                                                                    alignItems=
                                                                        "center"
                                                                >
                                                                    {
                                                                        row.status ===
                                                                        "success"
                                                                            ? (
                                                                                <CheckCircleRounded
                                                                                    sx={{
                                                                                        color:
                                                                                            "#34d399",
                                                                                        fontSize:
                                                                                            17,
                                                                                    }}
                                                                                />
                                                                            )
                                                                            : (
                                                                                <ErrorOutlineRounded
                                                                                    sx={{
                                                                                        color:
                                                                                            "#fb7185",
                                                                                        fontSize:
                                                                                            17,
                                                                                    }}
                                                                                />
                                                                            )
                                                                    }

                                                                    <Typography
                                                                        sx={{
                                                                            color:
                                                                                row.status ===
                                                                                "success"
                                                                                    ? "#34d399"
                                                                                    : "#fb7185",
                                                                            fontSize:
                                                                                11.5,
                                                                            fontWeight:
                                                                                700,
                                                                        }}
                                                                    >
                                                                        {row.status}
                                                                    </Typography>
                                                                </Stack>
                                                            </TableCell>

                                                            <TableCell
                                                                sx={{
                                                                    maxWidth:
                                                                        360,
                                                                }}
                                                            >
                                                                {row.message}
                                                            </TableCell>

                                                            <TableCell>
                                                                {row.duration_ms} ms
                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    formatDate(
                                                                        row.finished_at
                                                                    )
                                                                }
                                                            </TableCell>
                                                        </TableRow>
                                                    )
                                                )
                                            }
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </Box>
                        </Stack>
                    )
                }


                <Dialog
                    open={
                        editorOpen
                    }
                    onClose={
                        () =>
                            setEditorOpen(
                                false
                            )
                    }
                    fullWidth
                    maxWidth="sm"
                    PaperProps={{
                        sx: {
                            border:
                                "1px solid rgba(255,122,18,.36)",
                            borderRadius:
                                "17px",
                            color:
                                "#f8fafc",
                            background:
                                "linear-gradient(145deg, #111923 0%, #09111c 100%)",
                            boxShadow:
                                "0 28px 90px rgba(0,0,0,.65)",
                        },
                    }}
                >
                    <DialogTitle>
                        {
                            editingRule
                                ? "Configure Automation"
                                : "Create Automation"
                        }
                    </DialogTitle>

                    <Divider
                        sx={{
                            borderColor:
                                "rgba(148,163,184,.14)",
                        }}
                    />

                    <DialogContent>
                        <Stack
                            spacing={1.5}
                            sx={{
                                mt:
                                    .5,
                            }}
                        >
                            <TextField
                                required
                                fullWidth
                                label="Automation Name"
                                value={
                                    form.name
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm({
                                            ...form,
                                            name:
                                                event.target.value,
                                        })
                                }
                                sx={
                                    fieldSx
                                }
                            />

                            <TextField
                                fullWidth
                                multiline
                                minRows={2}
                                label="Description"
                                value={
                                    form.description
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm({
                                            ...form,
                                            description:
                                                event.target.value,
                                        })
                                }
                                sx={
                                    fieldSx
                                }
                            />

                            <TextField
                                select
                                fullWidth
                                label="Trigger"
                                value={
                                    form.triggerType
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm({
                                            ...form,
                                            triggerType:
                                                event.target.value as
                                                RuleForm["triggerType"],
                                        })
                                }
                                sx={
                                    fieldSx
                                }
                            >
                                <MenuItem
                                    value="manual"
                                >
                                    Manual / Run Now
                                </MenuItem>

                                <MenuItem
                                    value="schedule"
                                >
                                    Scheduled
                                </MenuItem>
                            </TextField>


                            {
                                form.triggerType ===
                                "schedule"
                                &&
                                (
                                    <TextField
                                        fullWidth
                                        type="number"
                                        label="Repeat Every (minutes)"
                                        value={
                                            form.scheduleMinutes
                                        }
                                        onChange={
                                            (
                                                event
                                            ) =>
                                                setForm({
                                                    ...form,
                                                    scheduleMinutes:
                                                        event.target.value,
                                                })
                                        }
                                        inputProps={{
                                            min:
                                                1,
                                        }}
                                        helperText="Examples: 60 = hourly, 1440 = daily, 10080 = weekly"
                                        sx={
                                            fieldSx
                                        }
                                    />
                                )
                            }


                            <TextField
                                select
                                fullWidth
                                label="Action"
                                value={
                                    form.actionType
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm({
                                            ...form,
                                            actionType:
                                                event.target.value as
                                                RuleForm["actionType"],
                                        })
                                }
                                sx={
                                    fieldSx
                                }
                            >
                                <MenuItem
                                    value="automation_event"
                                >
                                    Create Automation Center Event
                                </MenuItem>

                                <MenuItem
                                    value="audit_log"
                                >
                                    Write ERP Audit Log
                                </MenuItem>
                            </TextField>


                            <TextField
                                fullWidth
                                multiline
                                minRows={2}
                                label="Action Message"
                                value={
                                    form.actionMessage
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm({
                                            ...form,
                                            actionMessage:
                                                event.target.value,
                                        })
                                }
                                sx={
                                    fieldSx
                                }
                            />


                            <FormControlLabel
                                control={
                                    <Switch
                                        checked={
                                            form.enabled
                                        }
                                        onChange={
                                            (
                                                event
                                            ) =>
                                                setForm({
                                                    ...form,
                                                    enabled:
                                                        event.target.checked,
                                                })
                                        }
                                    />
                                }
                                label="Enable this automation"
                            />
                        </Stack>
                    </DialogContent>

                    <DialogActions
                        sx={{
                            px:
                                3,
                            pb:
                                2.4,
                        }}
                    >
                        <Button
                            onClick={
                                () =>
                                    setEditorOpen(
                                        false
                                    )
                            }
                            sx={{
                                color:
                                    "#cbd5e1",
                                textTransform:
                                    "none",
                            }}
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="contained"
                            disabled={
                                loading
                            }
                            onClick={
                                () =>
                                    void saveRule()
                            }
                            sx={{
                                color:
                                    "#111827",
                                background:
                                    "#ff7a12",
                                borderRadius:
                                    "10px",
                                fontWeight:
                                    800,
                                textTransform:
                                    "none",

                                "&:hover": {
                                    background:
                                        "#ff8d34",
                                },
                            }}
                        >
                            {
                                editingRule
                                    ? "Save Changes"
                                    : "Create Automation"
                            }
                        </Button>
                    </DialogActions>
                </Dialog>
            </Box>
        </DashboardLayout>
    );
}