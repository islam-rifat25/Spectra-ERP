/* SPECTRA ATTENDANCE EXACT PAYMENT KPI V16_1 */
/* SPECTRA ATTENDANCE REGISTER CORNERS V1 */
import "../../styles/spectra-payment-kpi-unified.css";
import "../../styles/payments.css";
import { AttendanceV2DayToolbar, AttendanceV2RowTools } from "./AttendanceV2Controls";
/* SPECTRA ATTENDANCE V2 UI CONTROLS V1 */
import {
    Alert,
    Box,
    Button,
    Checkbox,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    InputAdornment,
    MenuItem,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Tooltip,
    Typography,
} from "@mui/material";

import GroupsOutlined
    from "@mui/icons-material/GroupsOutlined";

import CheckCircleOutline
    from "@mui/icons-material/CheckCircleOutline";

import CancelOutlined
    from "@mui/icons-material/CancelOutlined";

import AccessTimeOutlined
    from "@mui/icons-material/AccessTimeOutlined";

import EventBusyOutlined
    from "@mui/icons-material/EventBusyOutlined";

import TimerOutlined
    from "@mui/icons-material/TimerOutlined";

import LoginOutlined
    from "@mui/icons-material/LoginOutlined";

import LogoutOutlined
    from "@mui/icons-material/LogoutOutlined";

import VisibilityOutlined
    from "@mui/icons-material/VisibilityOutlined";

import EditOutlined
    from "@mui/icons-material/EditOutlined";

import AddOutlined
    from "@mui/icons-material/AddOutlined";

import RefreshOutlined
    from "@mui/icons-material/RefreshOutlined";

import SearchOutlined
    from "@mui/icons-material/SearchOutlined";

import CloseOutlined
    from "@mui/icons-material/CloseOutlined";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import {
    AttendanceEmployee,
    AttendanceInput,
    AttendancePrayerLog,
    AttendancePrayerName,
    AttendanceRow,
    AttendanceService,
    AttendanceStatus,
} from "../../services/AttendanceService";


/* ============================================================
   SPECTRA ATTENDANCE UI V1
============================================================ */


type AttendanceDialogMode =
    | "create"
    | "edit"
    | "view"
    | null;


type AttendanceForm = {

    status: AttendanceStatus;

    check_in: string;

    check_out: string;

    work_hours: string;

    overtime_hours: string;

    notes: string;

};


const statusOptions:
    AttendanceStatus[] =
[
    "Present",
    "Absent",
    "Late",
    "Half Day",
    "Leave",
];


const prayerNames:
    AttendancePrayerName[] =
[
    "Dhuhr",
    "Asr",
    "Maghrib",
    "Isha",
];


function localDate():
    string {

    const now =
        new Date();


    const year =
        now.getFullYear();


    const month =
        String(
            now.getMonth()
            +
            1
        ).padStart(
            2,
            "0"
        );


    const day =
        String(
            now.getDate()
        ).padStart(
            2,
            "0"
        );


    return (
        `${year}-${month}-${day}`
    );

}


function localTime():
    string {

    const now =
        new Date();


    const hour =
        String(
            now.getHours()
        ).padStart(
            2,
            "0"
        );


    const minute =
        String(
            now.getMinutes()
        ).padStart(
            2,
            "0"
        );


    return `${hour}:${minute}`;

}


function safeNumber(
    value: unknown
): number {

    const number =
        Number(
            value
            ??
            0
        );


    return Number.isFinite(
        number
    )
        ? number
        : 0;

}


function decimal(
    value: unknown
): string {

    const number =
        safeNumber(
            value
        );


    return number.toLocaleString(
        "en-US",
        {
            maximumFractionDigits:
                2,
        }
    );

}


function hoursBetween(
    checkIn: string | null,
    checkOut: string
): number {

    if (
        !checkIn
        ||
        !checkOut
    ) {

        return 0;
    }


    const parse =
        (
            value:
                string
        ) => {

            const parts =
                value
                    .slice(
                        0,
                        5
                    )
                    .split(
                        ":"
                    );


            if (
                parts.length !==
                2
            ) {

                return 0;
            }


            return (
                Number(
                    parts[0]
                )
                *
                60
                +
                Number(
                    parts[1]
                )
            );

        };


    const start =
        parse(
            checkIn
        );


    let end =
        parse(
            checkOut
        );


    if (
        end <
        start
    ) {

        end +=
            24
            *
            60;

    }


    return (
        Math.round(
            (
                (
                    end
                    -
                    start
                )
                /
                60
            )
            *
            100
        )
        /
        100
    );

}


function statusColor(
    status:
        string
): string {

    if (
        status ===
        "Present"
    ) {

        return "#34D399";
    }


    if (
        status ===
        "Absent"
    ) {

        return "#F87171";
    }


    if (
        status ===
        "Late"
    ) {

        return "#FBBF24";
    }


    if (
        status ===
        "Half Day"
    ) {

        return "#60A5FA";
    }


    if (
        status ===
        "Leave"
    ) {

        return "#C084FC";
    }


    return "#718096";

}


const fieldSx = {

    "& .MuiOutlinedInput-root": {

        borderRadius:
            2,

        background:
            "rgba(15,23,42,0.42)",

    },

};


export default function AttendancePage() {


    const [
        selectedDate,
        setSelectedDate,
    ] =
        useState(
            localDate()
        );


    const [
        employees,
        setEmployees,
    ] =
        useState<
            AttendanceEmployee[]
        >(
            []
        );


    const [
        attendance,
        setAttendance,
    ] =
        useState<
            AttendanceRow[]
        >(
            []
        );


    const [
        prayerLogs,
        setPrayerLogs,
    ] =
        useState<
            AttendancePrayerLog[]
        >(
            []
        );


    const [
        prayerBusy,
        setPrayerBusy,
    ] =
        useState<
            string
            |
            null
        >(
            null
        );


    const [
        search,
        setSearch,
    ] =
        useState(
            ""
        );


    const [
        loading,
        setLoading,
    ] =
        useState(
            true
        );


    const [
        error,
        setError,
    ] =
        useState(
            ""
        );


    const [
        actionEmployeeId,
        setActionEmployeeId,
    ] =
        useState<
            number
            |
            null
        >(
            null
        );


    const [
        dialogMode,
        setDialogMode,
    ] =
        useState<
            AttendanceDialogMode
        >(
            null
        );


    const [
        dialogEmployee,
        setDialogEmployee,
    ] =
        useState<
            AttendanceEmployee
            |
            null
        >(
            null
        );


    const [
        dialogAttendance,
        setDialogAttendance,
    ] =
        useState<
            AttendanceRow
            |
            null
        >(
            null
        );


    const [
        form,
        setForm,
    ] =
        useState<
            AttendanceForm
        >({
            status:
                "Present",

            check_in:
                "",

            check_out:
                "",

            work_hours:
                "0",

            overtime_hours:
                "0",

            notes:
                "",
        });


    const [
        dialogSaving,
        setDialogSaving,
    ] =
        useState(
            false
        );


    const [
        dialogError,
        setDialogError,
    ] =
        useState(
            ""
        );


    const [
        checkoutOpen,
        setCheckoutOpen,
    ] =
        useState(
            false
        );


    const [
        checkoutEmployee,
        setCheckoutEmployee,
    ] =
        useState<
            AttendanceEmployee
            |
            null
        >(
            null
        );


    const [
        checkoutAttendance,
        setCheckoutAttendance,
    ] =
        useState<
            AttendanceRow
            |
            null
        >(
            null
        );


    const [
        checkoutTime,
        setCheckoutTime,
    ] =
        useState(
            ""
        );


    const [
        checkoutWorkHours,
        setCheckoutWorkHours,
    ] =
        useState(
            "0"
        );


    const [
        checkoutOvertimeHours,
        setCheckoutOvertimeHours,
    ] =
        useState(
            "0"
        );


    const [
        checkoutSaving,
        setCheckoutSaving,
    ] =
        useState(
            false
        );


    const [
        checkoutError,
        setCheckoutError,
    ] =
        useState(
            ""
        );


    const loadAttendance =
        async () => {

            setLoading(
                true
            );

            setError(
                ""
            );


            try {

                const [
                    employeeRows,
                    attendanceRows,
                    prayerRows,
                ] =
                    await Promise.all([
                        AttendanceService.employees(),

                        AttendanceService.getByDate(
                            selectedDate
                        ),

                        AttendanceService.getPrayerLogsByDate(
                            selectedDate
                        ),
                    ]);


                setEmployees(
                    employeeRows.filter(
                        (
                            employee
                        ) =>
                            Boolean(
                                Number(
                                    employee.is_active
                                )
                            )
                    )
                );


                setAttendance(
                    attendanceRows
                );


                setPrayerLogs(
                    prayerRows
                );

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setError(
                    cause instanceof Error
                        ? cause.message
                        : "Attendance data could not be loaded."
                );

            }
            finally {

                setLoading(
                    false
                );

            }

        };


    useEffect(
        () => {

            void loadAttendance();

        },
        [
            selectedDate,
        ]
    );


    const rowByEmployee =
        useMemo(
            () => {

                const map =
                    new Map<
                        number,
                        AttendanceRow
                    >();


                for (
                    const row
                    of attendance
                ) {

                    map.set(
                        Number(
                            row.employee_id
                        ),
                        row
                    );

                }


                return map;

            },
            [
                attendance,
            ]
        );


    const prayerSet =
        useMemo(
            () => {

                return new Set(
                    prayerLogs.map(
                        (
                            log
                        ) =>
                            `${Number(log.employee_id)}:${log.prayer_name}`
                    )
                );

            },
            [
                prayerLogs,
            ]
        );


    const filteredEmployees =
        useMemo(
            () => {

                const key =
                    search
                        .trim()
                        .toLowerCase();


                if (
                    !key
                ) {

                    return employees;
                }


                return employees.filter(
                    (
                        employee
                    ) => {

                        const values =
                            [
                                employee.full_name,
                                employee.employee_code,
                                employee.mobile,
                                employee.department,
                                employee.designation,
                            ];


                        return values.some(
                            (
                                value
                            ) =>
                                String(
                                    value
                                    ??
                                    ""
                                )
                                    .toLowerCase()
                                    .includes(
                                        key
                                    )
                        );

                    }
                );

            },
            [
                employees,
                search,
            ]
        );


    const counts =
        useMemo(
            () => {

                const result = {

                    total:
                        employees.length,

                    present:
                        0,

                    absent:
                        0,

                    late:
                        0,

                    halfDay:
                        0,

                    leave:
                        0,

                    overtime:
                        0,

                    unmarked:
                        0,

                };


                for (
                    const employee
                    of employees
                ) {

                    const row =
                        rowByEmployee.get(
                            employee.id
                        );


                    if (
                        !row
                    ) {

                        result.unmarked +=
                            1;

                        continue;
                    }


                    if (
                        row.status ===
                        "Present"
                    ) {

                        result.present +=
                            1;

                    }
                    else if (
                        row.status ===
                        "Absent"
                    ) {

                        result.absent +=
                            1;

                    }
                    else if (
                        row.status ===
                        "Late"
                    ) {

                        result.late +=
                            1;

                    }
                    else if (
                        row.status ===
                        "Half Day"
                    ) {

                        result.halfDay +=
                            1;

                    }
                    else if (
                        row.status ===
                        "Leave"
                    ) {

                        result.leave +=
                            1;

                    }


                    result.overtime +=
                        safeNumber(
                            row.overtime_hours
                        );

                }


                return result;

            },
            [
                employees,
                rowByEmployee,
            ]
        );


    const openCreate =
        (
            employee:
                AttendanceEmployee
        ) => {

            setDialogEmployee(
                employee
            );

            setDialogAttendance(
                null
            );

            setDialogMode(
                "create"
            );

            setDialogError(
                ""
            );

            setForm({
                status:
                    "Present",

                check_in:
                    selectedDate ===
                        localDate()
                        ? localTime()
                        : "",

                check_out:
                    "",

                work_hours:
                    "0",

                overtime_hours:
                    "0",

                notes:
                    "",
            });

        };


    const openExisting =
        (
            employee:
                AttendanceEmployee,
            row:
                AttendanceRow,
            mode:
                "edit"
                |
                "view"
        ) => {

            setDialogEmployee(
                employee
            );

            setDialogAttendance(
                row
            );

            setDialogMode(
                mode
            );

            setDialogError(
                ""
            );

            setForm({
                status:
                    row.status,

                check_in:
                    row.check_in
                    ??
                    "",

                check_out:
                    row.check_out
                    ??
                    "",

                work_hours:
                    String(
                        row.work_hours
                        ??
                        0
                    ),

                overtime_hours:
                    String(
                        row.overtime_hours
                        ??
                        0
                    ),

                notes:
                    row.notes
                    ??
                    "",
            });

        };


    const closeAttendanceDialog =
        () => {

            if (
                dialogSaving
            ) {

                return;
            }


            setDialogMode(
                null
            );

            setDialogEmployee(
                null
            );

            setDialogAttendance(
                null
            );

            setDialogError(
                ""
            );

        };


    const saveAttendance =
        async () => {

            if (
                !dialogEmployee
                ||
                !dialogMode
                ||
                dialogMode ===
                    "view"
            ) {

                return;
            }


            const workHours =
                safeNumber(
                    form.work_hours
                );


            const overtimeHours =
                safeNumber(
                    form.overtime_hours
                );


            if (
                workHours <
                0
                ||
                overtimeHours <
                0
            ) {

                setDialogError(
                    "Working Hours and Holiday OT cannot be negative."
                );

                return;
            }


            setDialogSaving(
                true
            );

            setDialogError(
                ""
            );


            try {

                const isNonWorking =
                    form.status ===
                        "Absent"
                    ||
                    form.status ===
                        "Leave";


                const input:
                    AttendanceInput =
                {
                    employee_id:
                        dialogEmployee.id,

                    date:
                        selectedDate,

                    status:
                        form.status,

                    check_in:
                        isNonWorking
                            ? null
                            : (
                                form.check_in
                                ||
                                null
                            ),

                    check_out:
                        isNonWorking
                            ? null
                            : (
                                form.check_out
                                ||
                                null
                            ),

                    work_hours:
                        isNonWorking
                            ? 0
                            : workHours,

                    overtime_hours:
                        isNonWorking
                            ? 0
                            : overtimeHours,

                    notes:
                        form.notes.trim()
                        ||
                        null,

                    created_by:
                        null,

                    updated_by:
                        null,
                };


                if (
                    dialogMode ===
                    "create"
                ) {

                    await AttendanceService.create(
                        input
                    );

                }
                else if (
                    dialogAttendance
                ) {

                    await AttendanceService.update(
                        dialogAttendance.id,
                        input
                    );

                }


                await AttendanceService
                    .v2RecalculateDay(
                        dialogEmployee.id,
                        selectedDate
                    );


                closeAttendanceDialog();


                await loadAttendance();

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setDialogError(
                    cause instanceof Error
                        ? cause.message
                        : "Attendance could not be saved."
                );

            }
            finally {

                setDialogSaving(
                    false
                );

            }

        };


    const quickCheckIn =
        async (
            employee:
                AttendanceEmployee
        ) => {

            setActionEmployeeId(
                employee.id
            );

            setError(
                ""
            );


            try {

                await AttendanceService.checkIn(
                    employee.id,
                    selectedDate,
                    localTime()
                );


                await loadAttendance();

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setError(
                    cause instanceof Error
                        ? cause.message
                        : "Employee could not be checked in."
                );

            }
            finally {

                setActionEmployeeId(
                    null
                );

            }

        };


    const openCheckout =
        (
            employee:
                AttendanceEmployee,
            row:
                AttendanceRow
        ) => {

            const time =
                localTime();


            setCheckoutEmployee(
                employee
            );

            setCheckoutAttendance(
                row
            );

            setCheckoutTime(
                time
            );

            setCheckoutWorkHours(
                String(
                    hoursBetween(
                        row.check_in,
                        time
                    )
                )
            );

            setCheckoutOvertimeHours(
                String(
                    row.overtime_hours
                    ??
                    0
                )
            );

            setCheckoutError(
                ""
            );

            setCheckoutOpen(
                true
            );

        };


    const closeCheckout =
        () => {

            if (
                checkoutSaving
            ) {

                return;
            }


            setCheckoutOpen(
                false
            );

            setCheckoutEmployee(
                null
            );

            setCheckoutAttendance(
                null
            );

            setCheckoutError(
                ""
            );

        };


    const saveCheckout =
        async () => {

            if (
                !checkoutEmployee
                ||
                !checkoutAttendance
            ) {

                return;
            }


            const workHours =
                safeNumber(
                    checkoutWorkHours
                );


            const overtimeHours =
                safeNumber(
                    checkoutOvertimeHours
                );


            if (
                workHours <
                0
                ||
                overtimeHours <
                0
            ) {

                setCheckoutError(
                    "Working Hours and Holiday OT cannot be negative."
                );

                return;
            }


            if (
                !checkoutTime
            ) {

                setCheckoutError(
                    "Check Out Time is required."
                );

                return;
            }


            setCheckoutSaving(
                true
            );

            setCheckoutError(
                ""
            );


            try {

                await AttendanceService.checkOut(
                    checkoutEmployee.id,
                    selectedDate,
                    checkoutTime,
                    workHours,
                    overtimeHours
                );


                await AttendanceService
                    .v2RecalculateDay(
                        checkoutEmployee.id,
                        selectedDate
                    );


                closeCheckout();


                await loadAttendance();

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setCheckoutError(
                    cause instanceof Error
                        ? cause.message
                        : "Employee could not be checked out."
                );

            }
            finally {

                setCheckoutSaving(
                    false
                );

            }

        };


    const setPrayerChecked =
        async (
            employee:
                AttendanceEmployee,
            row:
                AttendanceRow,
            prayerName:
                AttendancePrayerName,
            checked:
                boolean
        ) => {

            const busyKey =
                `${employee.id}:${prayerName}`;


            setPrayerBusy(
                busyKey
            );

            setError(
                ""
            );


            try {

                await AttendanceService.setPrayer(
                    employee.id,
                    row.id,
                    selectedDate,
                    prayerName,
                    checked
                );


                const rows =
                    await AttendanceService
                        .getPrayerLogsByDate(
                            selectedDate
                        );


                setPrayerLogs(
                    rows
                );

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setError(
                    cause instanceof Error
                        ? cause.message
                        : "Namaz confirmation could not be updated."
                );

            }
            finally {

                setPrayerBusy(
                    null
                );

            }

        };


    const isToday =
        selectedDate ===
        localDate();


    const kpis =
        [
            {
                label:
                    "Total Employees",

                value:
                    counts.total,

                note:
                    `${counts.unmarked} unmarked`,

                color:
                    "#A78BFA",

                icon:
                    <GroupsOutlined />,
            },

            {
                label:
                    "Present",

                value:
                    counts.present,

                note:
                    "Marked present",

                color:
                    "#34D399",

                icon:
                    <CheckCircleOutline />,
            },

            {
                label:
                    "Absent",

                value:
                    counts.absent,

                note:
                    "Marked absent",

                color:
                    "#F87171",

                icon:
                    <CancelOutlined />,
            },

            {
                label:
                    "Late",

                value:
                    counts.late,

                note:
                    "Late attendance",

                color:
                    "#FBBF24",

                icon:
                    <AccessTimeOutlined />,
            },

            {
                label:
                    "Half Day",

                value:
                    counts.halfDay,

                note:
                    "Half-day duty",

                color:
                    "#60A5FA",

                icon:
                    <TimerOutlined />,
            },

            {
                label:
                    "Leave",

                value:
                    counts.leave,

                note:
                    "On leave",

                color:
                    "#C084FC",

                icon:
                    <EventBusyOutlined />,
            },

            {
                label:
                    "Holiday OT",

                value:
                    decimal(
                        counts.overtime
                    ),

                note:
                    "Paid-holiday work",

                color:
                    "#F97316",

                icon:
                    <TimerOutlined />,
            },
        ];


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
                    px: {
                        xs:
                            2,
                        md:
                            3,
                    },

                    py:
                        3,

                    minHeight:
                        "100%",
                }}
            >

                {/* ====================================================
                    PAGE HEADER
                ==================================================== */}

                <Box
                    sx={{
                        display:
                            "flex",

                        justifyContent:
                            "space-between",

                        alignItems: {
                            xs:
                                "flex-start",
                            md:
                                "center",
                        },

                        flexDirection: {
                            xs:
                                "column",
                            md:
                                "row",
                        },

                        gap:
                            2,

                        mb:
                            2.25,
                    }}
                >

                    <Box>

                        <Typography
                            sx={{
                                color:
                                    "#F97316",

                                fontSize:
                                    10.5,

                                fontWeight:
                                    850,

                                letterSpacing:
                                    1.15,

                                mb:
                                    0.6,
                            }}
                        >
                            ATTENDANCE MANAGEMENT
                        </Typography>


                        <Typography
                            sx={{
                                color:
                                    "#F8FAFC",

                                fontSize: {
                                    xs:
                                        26,
                                    md:
                                        30,
                                },

                                lineHeight:
                                    1.1,

                                fontWeight:
                                    850,
                            }}
                        >
                            Attendance
                        </Typography>


                        <Typography
                            sx={{
                                color:
                                    "#8492A6",

                                fontSize:
                                    12.5,

                                mt:
                                    0.65,
                            }}
                        >
                            Daily attendance, actual work, breaks and monthly OT tracking.
                        </Typography>

                    </Box>


                    <Box
                        sx={{
                            display:
                                "flex",

                            alignItems:
                                "center",

                            gap:
                                1,

                            flexWrap:
                                "wrap",
                        }}
                    >

                        <TextField
                            type="date"
                            size="small"
                            label="Attendance Date"
                            value={
                                selectedDate
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setSelectedDate(
                                        event.target.value
                                    )
                            }
                            InputLabelProps={{
                                shrink:
                                    true,
                            }}
                            sx={{
                                ...fieldSx,

                                width:
                                    175,
                            }}
                        />


                        <Button
                            variant="outlined"
                            startIcon={
                                <RefreshOutlined
                                    sx={{
                                        fontSize:
                                            "18px !important",
                                    }}
                                />
                            }
                            onClick={
                                () =>
                                    void loadAttendance()
                            }
                            disabled={
                                loading
                            }
                            sx={{
                                height:
                                    40,

                                color:
                                    "#38BDF8",

                                borderColor:
                                    "rgba(56,189,248,0.58)",

                                background:
                                    "rgba(56,189,248,0.07)",

                                textTransform:
                                    "none",

                                fontWeight:
                                    800,

                                "&:hover": {
                                    color:
                                        "#7DD3FC",

                                    borderColor:
                                        "#38BDF8",

                                    background:
                                        "rgba(56,189,248,0.14)",
                                },
                            }}
                        >
                            Refresh
                        </Button>

                    </Box>

                </Box>


                {
                    error
                    ? (
                        <Alert
                            severity="error"
                            sx={{
                                mb:
                                    2,
                            }}
                        >
                            {error}
                        </Alert>
                    )
                    : null
                }


                {/* ====================================================
                    KPI
                ==================================================== */}

                <Box
                    sx={{
                        display:
                            "grid",

                        gridTemplateColumns: {
                            xs:
                                "1fr",
                            sm:
                                "repeat(2, minmax(0,1fr))",
                            lg:
                                "repeat(4, minmax(0,1fr))",
                            xl:
                                "repeat(7, minmax(0,1fr))",
                        },

                        gap:
                            1.2,

                        mb:
                            2,
                    }}
                >

                    {
                        kpis.map(
                            (
                                item
                            ) => (

                                <Paper
                                    key={item.label}
                                    elevation={0}
                                    className={
                                        `spectra-payment-kpi spectra-attendance-payment-kpi ${
                                            item.label === "Total Employees"
                                                ? "spectra-attendance-kpi-total"
                                                : item.label === "Present"
                                                    ? "spectra-attendance-kpi-present"
                                                    : item.label === "Absent"
                                                        ? "spectra-attendance-kpi-absent"
                                                        : item.label === "Late"
                                                            ? "spectra-attendance-kpi-late"
                                                            : item.label === "Half Day"
                                                                ? "spectra-attendance-kpi-half"
                                                                : item.label === "Leave"
                                                                    ? "spectra-attendance-kpi-leave"
                                                                    : "spectra-attendance-kpi-holiday"
                                        }`
                                    }
                                >

                                    <Box className="spectra-payment-kpi-icon">
                                        {item.icon}
                                    </Box>

                                    <Box className="spectra-payment-kpi-copy">

                                        <Typography>
                                            {item.label}
                                        </Typography>

                                        <strong>
                                            {item.value}
                                        </strong>

                                        <span className="spectra-attendance-kpi-note">
                                            {item.note}
                                        </span>

                                    </Box>

                                </Paper>
                            )
                        )
                    }

                </Box>


                {/* ====================================================
                    REGISTER
                ==================================================== */}

                <Paper
                    elevation={0}
                    sx={{
                        overflow:
                            "hidden",

                        borderRadius:
                            "28px",

                        isolation:
                            "isolate",

                        border:
                            "1px solid rgba(148,163,184,0.14)",

                        background:
                            "rgba(8,19,33,0.82)",
                    }}
                >

                    <Box
                        sx={{
                            px:
                                1.7,

                            py:
                                1.35,

                            display:
                                "flex",

                            justifyContent:
                                "space-between",

                            alignItems: {
                                xs:
                                    "stretch",
                                md:
                                    "center",
                            },

                            flexDirection: {
                                xs:
                                    "column",
                                md:
                                    "row",
                            },

                            gap:
                                1.2,
                        }}
                    >

                        <Box>

                            <Typography
                                sx={{
                                    color:
                                        "#F8FAFC",

                                    fontSize:
                                        14,

                                    fontWeight:
                                        850,
                                }}
                            >
                                Employee Attendance Register
                            </Typography>


                            <Typography
                                sx={{
                                    color:
                                        "#718096",

                                    fontSize:
                                        10.5,

                                    mt:
                                        0.2,
                                }}
                            >
                                {
                                    `${employees.length} employees • ${attendance.length} marked • ${counts.unmarked} unmarked`
                                }
                            </Typography>

                        </Box>


                        <TextField
                            size="small"
                            placeholder="Search employee..."
                            value={
                                search
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setSearch(
                                        event.target.value
                                    )
                            }
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment
                                        position="start"
                                    >
                                        <SearchOutlined
                                            sx={{
                                                fontSize:
                                                    18,

                                                color:
                                                    "#718096",
                                            }}
                                        />
                                    </InputAdornment>
                                ),
                            }}
                            sx={{
                                ...fieldSx,

                                width: {
                                    xs:
                                        "100%",
                                    md:
                                        260,
                                },
                            }}
                        />

                    </Box>


                                        <AttendanceV2DayToolbar
                        date={
                            selectedDate
                        }
                        onChanged={
                            () =>
                                void loadAttendance()
                        }
                    />


                    <TableContainer
                        sx={{
                            borderRadius:
                                0,

                            overflowX:
                                "auto",

                            overflowY:
                                "hidden",

                            "& .MuiTable-root": {
                                borderCollapse:
                                    "separate",

                                borderSpacing:
                                    0,
                            },

                            "& .MuiTableBody-root .MuiTableRow-root:last-of-type .MuiTableCell-root": {
                                borderBottom:
                                    "none",
                            },

                            "& .MuiTableBody-root .MuiTableRow-root:last-of-type .MuiTableCell-root:first-of-type": {
                                borderBottomLeftRadius:
                                    "27px",
                            },

                            "& .MuiTableBody-root .MuiTableRow-root:last-of-type .MuiTableCell-root:last-of-type": {
                                borderBottomRightRadius:
                                    "27px",
                            },
                        }}
                    >

                        <Table
                            size="small"
                            sx={{
                                minWidth:
                                    1510,
                            }}
                        >

                            <TableHead>

                                <TableRow>

                                    {
                                        [
                                            "Employee",
                                            "Department",
                                            "Check In",
                                            "Check Out",
                                            "Actual Work",
                                            "Holiday OT",
                                            "Status",
                                            "Namaz",
                                            "Notes",
                                            "Action",
                                        ].map(
                                            (
                                                label
                                            ) => (

                                                <TableCell
                                                    key={
                                                        label
                                                    }
                                                    align={
                                                        [
                                                            "Actual Work",
                                                            "Holiday OT",
                                                            "Action",
                                                        ].includes(
                                                            label
                                                        )
                                                            ? "right"
                                                            : "left"
                                                    }
                                                    sx={{
                                                        color:
                                                            "#94A3B8",

                                                        fontSize:
                                                            10.5,

                                                        fontWeight:
                                                            800,

                                                        borderColor:
                                                            "rgba(148,163,184,0.12)",

                                                        background:
                                                            "rgba(30,41,59,0.52)",
                                                    }}
                                                >
                                                    {label}
                                                </TableCell>
                                            )
                                        )
                                    }

                                </TableRow>

                            </TableHead>


                            <TableBody>

                                {
                                    loading
                                    ? (
                                        <TableRow>

                                            <TableCell
                                                colSpan={10}
                                                align="center"
                                                sx={{
                                                    py:
                                                        7,

                                                    borderBottom:
                                                        "none",
                                                }}
                                            >
                                                <CircularProgress
                                                    size={28}
                                                />
                                            </TableCell>

                                        </TableRow>
                                    )
                                    : filteredEmployees.length ===
                                        0
                                        ? (
                                            <TableRow>

                                                <TableCell
                                                    colSpan={10}
                                                    align="center"
                                                    sx={{
                                                        py:
                                                            7,

                                                        color:
                                                            "#718096",

                                                        borderBottom:
                                                            "none",
                                                    }}
                                                >
                                                    No employees found.
                                                </TableCell>

                                            </TableRow>
                                        )
                                        : filteredEmployees.map(
                                            (
                                                employee
                                            ) => {

                                                const row =
                                                    rowByEmployee.get(
                                                        employee.id
                                                    )
                                                    ||
                                                    null;


                                                const busy =
                                                    actionEmployeeId ===
                                                    employee.id;


                                                return (

                                                    <TableRow
                                                        key={
                                                            employee.id
                                                        }
                                                        hover
                                                    >

                                                        <TableCell>

                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#F8FAFC",

                                                                    fontSize:
                                                                        12,

                                                                    fontWeight:
                                                                        800,
                                                                }}
                                                            >
                                                                {
                                                                    employee.full_name
                                                                }
                                                            </Typography>

                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#F97316",

                                                                    fontSize:
                                                                        10,

                                                                    fontWeight:
                                                                        750,

                                                                    mt:
                                                                        0.15,
                                                                }}
                                                            >
                                                                {
                                                                    employee.employee_code
                                                                }
                                                            </Typography>

                                                        </TableCell>


                                                        <TableCell>

                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#CBD5E1",

                                                                    fontSize:
                                                                        11.5,

                                                                    fontWeight:
                                                                        650,
                                                                }}
                                                            >
                                                                {
                                                                    employee.department
                                                                }
                                                            </Typography>

                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#718096",

                                                                    fontSize:
                                                                        10,

                                                                    mt:
                                                                        0.15,
                                                                }}
                                                            >
                                                                {
                                                                    employee.designation
                                                                }
                                                            </Typography>

                                                        </TableCell>


                                                        <TableCell>
                                                            {
                                                                row?.check_in
                                                                ||
                                                                "-"
                                                            }
                                                        </TableCell>


                                                        <TableCell>
                                                            {
                                                                row?.check_out
                                                                ||
                                                                "-"
                                                            }
                                                        </TableCell>


                                                        <TableCell
                                                            align="right"
                                                            sx={{
                                                                fontWeight:
                                                                    700,
                                                            }}
                                                        >
                                                            {
                                                                row
                                                                    ? decimal(
                                                                        row.work_hours
                                                                    )
                                                                    : "-"
                                                            }
                                                        </TableCell>


                                                        <TableCell
                                                            align="right"
                                                            sx={{
                                                                color:
                                                                    safeNumber(
                                                                        row?.overtime_hours
                                                                    ) >
                                                                        0
                                                                        ? "#F97316"
                                                                        : "#94A3B8",

                                                                fontWeight:
                                                                    750,
                                                            }}
                                                        >
                                                            {
                                                                row
                                                                    ? decimal(
                                                                        row.overtime_hours
                                                                    )
                                                                    : "-"
                                                            }
                                                        </TableCell>


                                                        <TableCell>

                                                            {
                                                                row
                                                                ? (
                                                                    <Chip
                                                                        size="small"
                                                                        label={
                                                                            row.status
                                                                        }
                                                                        sx={{
                                                                            height:
                                                                                24,

                                                                            color:
                                                                                statusColor(
                                                                                    row.status
                                                                                ),

                                                                            border:
                                                                                `1px solid ${statusColor(row.status)}45`,

                                                                            background:
                                                                                `${statusColor(row.status)}10`,

                                                                            fontWeight:
                                                                                750,

                                                                            fontSize:
                                                                                10.5,
                                                                        }}
                                                                    />
                                                                )
                                                                : (
                                                                    <Chip
                                                                        size="small"
                                                                        label="Unmarked"
                                                                        sx={{
                                                                            height:
                                                                                24,

                                                                            color:
                                                                                "#718096",

                                                                            border:
                                                                                "1px solid rgba(113,128,150,0.28)",

                                                                            background:
                                                                                "rgba(113,128,150,0.06)",

                                                                            fontWeight:
                                                                                700,

                                                                            fontSize:
                                                                                10.5,
                                                                        }}
                                                                    />
                                                                )
                                                            }

                                                        </TableCell>


                                                        {/* ==============================================
                                                            SPECTRA ATTENDANCE NAMAZ CHECKBOX V1
                                                        ============================================== */}

                                                        <TableCell
                                                            sx={{
                                                                minWidth:
                                                                    292,
                                                            }}
                                                        >

                                                            <Box
                                                                sx={{
                                                                    display:
                                                                        "flex",

                                                                    alignItems:
                                                                        "center",

                                                                    gap:
                                                                        0.45,

                                                                    whiteSpace:
                                                                        "nowrap",
                                                                }}
                                                            >

                                                                {
                                                                    prayerNames.map(
                                                                        (
                                                                            prayerName
                                                                        ) => {

                                                                            const checked =
                                                                                prayerSet.has(
                                                                                    `${employee.id}:${prayerName}`
                                                                                );


                                                                            const eligible =
                                                                                Boolean(
                                                                                    row
                                                                                    &&
                                                                                    [
                                                                                        "Present",
                                                                                        "Late",
                                                                                        "Half Day",
                                                                                    ].includes(
                                                                                        row.status
                                                                                    )
                                                                                );


                                                                            const busyKey =
                                                                                `${employee.id}:${prayerName}`;


                                                                            const disabled =
                                                                                !row
                                                                                ||
                                                                                prayerBusy ===
                                                                                    busyKey
                                                                                ||
                                                                                (
                                                                                    !eligible
                                                                                    &&
                                                                                    !checked
                                                                                );


                                                                            return (

                                                                                <Tooltip
                                                                                    key={
                                                                                        prayerName
                                                                                    }
                                                                                    title={
                                                                                        !row
                                                                                            ? "Add attendance first"
                                                                                            : !eligible
                                                                                                &&
                                                                                                !checked
                                                                                                ? "Available for Present, Late or Half Day"
                                                                                                : `${prayerName} Namaz`
                                                                                    }
                                                                                >

                                                                                    <Box
                                                                                        sx={{
                                                                                            display:
                                                                                                "flex",

                                                                                            alignItems:
                                                                                                "center",

                                                                                            gap:
                                                                                                0.1,

                                                                                            px:
                                                                                                0.35,

                                                                                            py:
                                                                                                0.15,

                                                                                            borderRadius:
                                                                                                1.4,

                                                                                            border:
                                                                                                checked
                                                                                                    ? "1px solid rgba(52,211,153,0.34)"
                                                                                                    : "1px solid rgba(148,163,184,0.13)",

                                                                                            background:
                                                                                                checked
                                                                                                    ? "rgba(52,211,153,0.055)"
                                                                                                    : "rgba(15,23,42,0.30)",

                                                                                            opacity:
                                                                                                disabled
                                                                                                    ? 0.52
                                                                                                    : 1,
                                                                                        }}
                                                                                    >

                                                                                        <Checkbox
                                                                                            size="small"
                                                                                            checked={
                                                                                                checked
                                                                                            }
                                                                                            disabled={
                                                                                                disabled
                                                                                            }
                                                                                            onChange={
                                                                                                (
                                                                                                    event
                                                                                                ) => {

                                                                                                    if (
                                                                                                        !row
                                                                                                    ) {

                                                                                                        return;
                                                                                                    }


                                                                                                    void setPrayerChecked(
                                                                                                        employee,
                                                                                                        row,
                                                                                                        prayerName,
                                                                                                        event.target.checked
                                                                                                    );

                                                                                                }
                                                                                            }
                                                                                            sx={{
                                                                                                p:
                                                                                                    0.25,

                                                                                                color:
                                                                                                    "rgba(148,163,184,0.55)",

                                                                                                "&.Mui-checked": {
                                                                                                    color:
                                                                                                        "#34D399",
                                                                                                },

                                                                                                "& .MuiSvgIcon-root": {
                                                                                                    fontSize:
                                                                                                        17,
                                                                                                },
                                                                                            }}
                                                                                        />


                                                                                        <Typography
                                                                                            sx={{
                                                                                                color:
                                                                                                    checked
                                                                                                        ? "#6EE7B7"
                                                                                                        : "#94A3B8",

                                                                                                fontSize:
                                                                                                    9.5,

                                                                                                fontWeight:
                                                                                                    checked
                                                                                                        ? 800
                                                                                                        : 650,

                                                                                                pr:
                                                                                                    0.35,
                                                                                            }}
                                                                                        >
                                                                                            {
                                                                                                prayerName ===
                                                                                                    "Dhuhr"
                                                                                                    ? "Dhuhr"
                                                                                                    : prayerName
                                                                                            }
                                                                                        </Typography>

                                                                                    </Box>

                                                                                </Tooltip>

                                                                            );

                                                                        }
                                                                    )
                                                                }

                                                            </Box>

                                                        </TableCell>


                                                        <TableCell
                                                            sx={{
                                                                maxWidth:
                                                                    210,

                                                                color:
                                                                    "#94A3B8",

                                                                fontSize:
                                                                    11,
                                                            }}
                                                        >
                                                            <Box
                                                                sx={{
                                                                    overflow:
                                                                        "hidden",

                                                                    whiteSpace:
                                                                        "nowrap",

                                                                    textOverflow:
                                                                        "ellipsis",
                                                                }}
                                                            >
                                                                {
                                                                    row?.notes
                                                                    ||
                                                                    "-"
                                                                }
                                                            </Box>
                                                        </TableCell>


                                                        <TableCell
                                                            align="right"
                                                        >

                                                            <Box
                                                                sx={{
                                                                    display:
                                                                        "flex",

                                                                    justifyContent:
                                                                        "flex-end",

                                                                    alignItems:
                                                                        "center",

                                                                    gap:
                                                                        0.65,

                                                                    whiteSpace:
                                                                        "nowrap",
                                                                }}
                                                            >

                                                                {
                                                                    isToday
                                                                    &&
                                                                    (
                                                                        !row
                                                                        ||
                                                                        (
                                                                            !row.check_in
                                                                            &&
                                                                            row.status !==
                                                                                "Absent"
                                                                            &&
                                                                            row.status !==
                                                                                "Leave"
                                                                        )
                                                                    )
                                                                    ? (
                                                                        <Tooltip title="Check In">

                                                                            <span>

                                                                                <IconButton
                                                                                    size="small"
                                                                                    disabled={
                                                                                        busy
                                                                                    }
                                                                                    onClick={
                                                                                        () =>
                                                                                            void quickCheckIn(
                                                                                                employee
                                                                                            )
                                                                                    }
                                                                                    sx={{
                                                                                        color:
                                                                                            "#34D399",

                                                                                        border:
                                                                                            "1px solid rgba(52,211,153,0.52)",

                                                                                        background:
                                                                                            "rgba(52,211,153,0.04)",

                                                                                        "&:hover": {
                                                                                            borderColor:
                                                                                                "#34D399",

                                                                                            background:
                                                                                                "rgba(52,211,153,0.11)",
                                                                                        },
                                                                                    }}
                                                                                >
                                                                                    {
                                                                                        busy
                                                                                            ? (
                                                                                                <CircularProgress
                                                                                                    size={16}
                                                                                                    color="inherit"
                                                                                                />
                                                                                            )
                                                                                            : (
                                                                                                <LoginOutlined
                                                                                                    sx={{
                                                                                                        fontSize:
                                                                                                            18,
                                                                                                    }}
                                                                                                />
                                                                                            )
                                                                                    }
                                                                                </IconButton>

                                                                            </span>

                                                                        </Tooltip>
                                                                    )
                                                                    : null
                                                                }


                                                                {
                                                                    isToday
                                                                    &&
                                                                    row?.check_in
                                                                    &&
                                                                    !row.check_out
                                                                    ? (
                                                                        <Tooltip title="Check Out">

                                                                            <IconButton
                                                                                size="small"
                                                                                onClick={
                                                                                    () =>
                                                                                        openCheckout(
                                                                                            employee,
                                                                                            row
                                                                                        )
                                                                                }
                                                                                sx={{
                                                                                    color:
                                                                                        "#F97316",

                                                                                    border:
                                                                                        "1px solid rgba(249,115,22,0.55)",

                                                                                    background:
                                                                                        "rgba(249,115,22,0.04)",

                                                                                    "&:hover": {
                                                                                        borderColor:
                                                                                            "#F97316",

                                                                                        background:
                                                                                            "rgba(249,115,22,0.11)",
                                                                                    },
                                                                                }}
                                                                            >
                                                                                <LogoutOutlined
                                                                                    sx={{
                                                                                        fontSize:
                                                                                            18,
                                                                                    }}
                                                                                />
                                                                            </IconButton>

                                                                        </Tooltip>
                                                                    )
                                                                    : null
                                                                }


                                                                {
                                                                    row
                                                                    ? (
                                                                        <>

                                                                                                                                                        <AttendanceV2RowTools
                                                                                employee={
                                                                                    employee
                                                                                }
                                                                                row={
                                                                                    row
                                                                                    ??
                                                                                    null
                                                                                }
                                                                                date={
                                                                                    selectedDate
                                                                                }
                                                                                onChanged={
                                                                                    () =>
                                                                                        void loadAttendance()
                                                                                }
                                                                            />


                                                                            <Tooltip title="View Attendance">

                                                                                <IconButton
                                                                                    size="small"
                                                                                    onClick={
                                                                                        () =>
                                                                                            openExisting(
                                                                                                employee,
                                                                                                row,
                                                                                                "view"
                                                                                            )
                                                                                    }
                                                                                    sx={{
                                                                                        color:
                                                                                            "#F97316",

                                                                                        border:
                                                                                            "1px solid rgba(249,115,22,0.52)",

                                                                                        "&:hover": {
                                                                                            borderColor:
                                                                                                "#F97316",

                                                                                            background:
                                                                                                "rgba(249,115,22,0.09)",
                                                                                        },
                                                                                    }}
                                                                                >
                                                                                    <VisibilityOutlined
                                                                                        sx={{
                                                                                            fontSize:
                                                                                                18,
                                                                                        }}
                                                                                    />
                                                                                </IconButton>

                                                                            </Tooltip>


                                                                            <Tooltip title="Edit Attendance">

                                                                                <IconButton
                                                                                    size="small"
                                                                                    onClick={
                                                                                        () =>
                                                                                            openExisting(
                                                                                                employee,
                                                                                                row,
                                                                                                "edit"
                                                                                            )
                                                                                    }
                                                                                    sx={{
                                                                                        color:
                                                                                            "#60A5FA",

                                                                                        border:
                                                                                            "1px solid rgba(96,165,250,0.52)",

                                                                                        "&:hover": {
                                                                                            borderColor:
                                                                                                "#60A5FA",

                                                                                            background:
                                                                                                "rgba(96,165,250,0.09)",
                                                                                        },
                                                                                    }}
                                                                                >
                                                                                    <EditOutlined
                                                                                        sx={{
                                                                                            fontSize:
                                                                                                18,
                                                                                        }}
                                                                                    />
                                                                                </IconButton>

                                                                            </Tooltip>

                                                                        </>
                                                                    )
                                                                    : (
                                                                        <>
                                                                            <AttendanceV2RowTools
                                                                                employee={
                                                                                    employee
                                                                                }
                                                                                row={
                                                                                    row
                                                                                    ??
                                                                                    null
                                                                                }
                                                                                date={
                                                                                    selectedDate
                                                                                }
                                                                                onChanged={
                                                                                    () =>
                                                                                        void loadAttendance()
                                                                                }
                                                                            />

<Tooltip title="Add Attendance">

                                                                            <IconButton
                                                                                size="small"
                                                                                onClick={
                                                                                    () =>
                                                                                        openCreate(
                                                                                            employee
                                                                                        )
                                                                                }
                                                                                sx={{
                                                                                    color:
                                                                                        "#60A5FA",

                                                                                    border:
                                                                                        "1px solid rgba(96,165,250,0.52)",

                                                                                    "&:hover": {
                                                                                        borderColor:
                                                                                            "#60A5FA",

                                                                                        background:
                                                                                            "rgba(96,165,250,0.09)",
                                                                                    },
                                                                                }}
                                                                            >
                                                                                <AddOutlined
                                                                                    sx={{
                                                                                        fontSize:
                                                                                            18,
                                                                                    }}
                                                                                />
                                                                            </IconButton>

                                                                        </Tooltip>

                                                                        </>
                                                                    )
                                                                }

                                                            </Box>

                                                        </TableCell>

                                                    </TableRow>

                                                );

                                            }
                                        )
                                }

                            </TableBody>

                        </Table>

                    </TableContainer>

                </Paper>


                {/* ====================================================
                    CREATE / EDIT / VIEW DIALOG
                ==================================================== */}

                <Dialog
                    open={
                        dialogMode !==
                        null
                    }
                    onClose={
                        closeAttendanceDialog
                    }
                    fullWidth
                    maxWidth="md"
                    PaperProps={{
                        sx: {
                            borderRadius:
                                3,

                            border:
                                "1px solid rgba(148,163,184,0.16)",

                            background:
                                "#0D1827",

                            backgroundImage:
                                "none",
                        },
                    }}
                >

                    <DialogTitle
                        sx={{
                            display:
                                "flex",

                            alignItems:
                                "center",

                            justifyContent:
                                "space-between",

                            gap:
                                2,

                            borderBottom:
                                "1px solid rgba(148,163,184,0.11)",
                        }}
                    >

                        <Box>

                            <Typography
                                sx={{
                                    color:
                                        "#F8FAFC",

                                    fontSize:
                                        18,

                                    fontWeight:
                                        850,
                                }}
                            >
                                {
                                    dialogMode ===
                                        "view"
                                        ? "Attendance Details"
                                        : dialogMode ===
                                            "edit"
                                            ? "Edit Attendance"
                                            : "Add Attendance"
                                }
                            </Typography>


                            <Typography
                                sx={{
                                    color:
                                        "#F97316",

                                    fontSize:
                                        11.5,

                                    fontWeight:
                                        750,

                                    mt:
                                        0.25,
                                }}
                            >
                                {
                                    dialogEmployee
                                        ? `${dialogEmployee.employee_code} • ${dialogEmployee.full_name} • ${selectedDate}`
                                        : selectedDate
                                }
                            </Typography>

                        </Box>


                        <IconButton
                            size="small"
                            onClick={
                                closeAttendanceDialog
                            }
                            disabled={
                                dialogSaving
                            }
                        >
                            <CloseOutlined />
                        </IconButton>

                    </DialogTitle>


                    <DialogContent
                        sx={{
                            pt:
                                "22px !important",
                        }}
                    >

                        {
                            dialogError
                            ? (
                                <Alert
                                    severity="error"
                                    sx={{
                                        mb:
                                            2,
                                    }}
                                >
                                    {dialogError}
                                </Alert>
                            )
                            : null
                        }


                        <Box
                            sx={{
                                display:
                                    "grid",

                                gridTemplateColumns: {
                                    xs:
                                        "1fr",
                                    md:
                                        "repeat(3, minmax(0,1fr))",
                                },

                                gap:
                                    1.5,
                            }}
                        >

                            <TextField
                                type="date"
                                size="small"
                                label="Attendance Date"
                                value={
                                    selectedDate
                                }
                                disabled={
                                    dialogMode ===
                                    "view"
                                }
                                onChange={
                                    event =>
                                        setSelectedDate(
                                            event.target.value
                                        )
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                                sx={
                                    fieldSx
                                }
                            />


                            <TextField
                                select
                                size="small"
                                label="Status"
                                value={
                                    form.status
                                }
                                disabled={
                                    dialogMode ===
                                    "view"
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm(
                                            (
                                                current
                                            ) => ({
                                                ...current,

                                                status:
                                                    event.target.value as AttendanceStatus,
                                            })
                                        )
                                }
                                sx={
                                    fieldSx
                                }
                            >

                                {
                                    statusOptions.map(
                                        (
                                            status
                                        ) => (

                                            <MenuItem
                                                key={
                                                    status
                                                }
                                                value={
                                                    status
                                                }
                                            >
                                                {status}
                                            </MenuItem>
                                        )
                                    )
                                }

                            </TextField>


                            <TextField
                                type="time"
                                size="small"
                                label="Check In"
                                value={
                                    form.check_in
                                }
                                disabled={
                                    dialogMode ===
                                        "view"
                                    ||
                                    form.status ===
                                        "Absent"
                                    ||
                                    form.status ===
                                        "Leave"
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm(
                                            (
                                                current
                                            ) => ({
                                                ...current,

                                                check_in:
                                                    event.target.value,
                                            })
                                        )
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                                sx={
                                    fieldSx
                                }
                            />


                            <TextField
                                type="time"
                                size="small"
                                label="Check Out"
                                value={
                                    form.check_out
                                }
                                disabled={
                                    dialogMode ===
                                        "view"
                                    ||
                                    form.status ===
                                        "Absent"
                                    ||
                                    form.status ===
                                        "Leave"
                                }
                                onChange={
                                    (
                                        event
                                    ) => {

                                        const checkOut =
                                            event.target.value;


                                        setForm(
                                            (
                                                current
                                            ) => ({
                                                ...current,

                                                check_out:
                                                    checkOut,

                                                work_hours:
                                                    current.check_in
                                                        ? String(
                                                            hoursBetween(
                                                                current.check_in,
                                                                checkOut
                                                            )
                                                        )
                                                        : current.work_hours,
                                            })
                                        );

                                    }
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                                sx={
                                    fieldSx
                                }
                            />


                            <TextField
                                size="small"
                                label="Actual Work"
                                value={
                                    form.work_hours
                                }
                                disabled={
                                    dialogMode ===
                                        "view"
                                    ||
                                    form.status ===
                                        "Absent"
                                    ||
                                    form.status ===
                                        "Leave"
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm(
                                            (
                                                current
                                            ) => ({
                                                ...current,

                                                work_hours:
                                                    event.target.value,
                                            })
                                        )
                                }
                                inputProps={{
                                    inputMode:
                                        "decimal",
                                }}
                                sx={
                                    fieldSx
                                }
                            />


                            <TextField
                                size="small"
                                label="Holiday OT (Auto)"
                                value={
                                    form.overtime_hours
                                }
                                disabled={
                                    dialogMode ===
                                        "view"
                                    ||
                                    form.status ===
                                        "Absent"
                                    ||
                                    form.status ===
                                        "Leave"
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm(
                                            (
                                                current
                                            ) => ({
                                                ...current,

                                                overtime_hours:
                                                    event.target.value,
                                            })
                                        )
                                }
                                inputProps={{
                                    inputMode:
                                        "decimal",
                                }}
                                sx={
                                    fieldSx
                                }
                            />




                            <TextField
                                size="small"
                                label="Notes"
                                value={
                                    form.notes
                                }
                                disabled={
                                    dialogMode ===
                                    "view"
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm(
                                            (
                                                current
                                            ) => ({
                                                ...current,

                                                notes:
                                                    event.target.value,
                                            })
                                        )
                                }
                                multiline
                                minRows={2}
                                sx={{
                                    ...fieldSx,

                                    gridColumn: {
                                        md:
                                            "1 / -1",
                                    },
                                }}
                            />

                        </Box>

                    </DialogContent>


                    <DialogActions
                        sx={{
                            px:
                                3,

                            py:
                                1.8,

                            borderTop:
                                "1px solid rgba(148,163,184,0.11)",
                        }}
                    >

                        <Button
                            onClick={
                                closeAttendanceDialog
                            }
                            disabled={
                                dialogSaving
                            }
                            sx={{
                                color:
                                    "#94A3B8",

                                textTransform:
                                    "none",

                                fontWeight:
                                    750,
                            }}
                        >
                            {
                                dialogMode ===
                                    "view"
                                    ? "Close"
                                    : "Cancel"
                            }
                        </Button>


                        {
                            dialogMode !==
                            "view"
                            ? (
                                <Button
                                    variant="contained"
                                    disabled={
                                        dialogSaving
                                    }
                                    onClick={
                                        () =>
                                            void saveAttendance()
                                    }
                                    sx={{
                                        minWidth:
                                            130,

                                        color:
                                            "#07131F",

                                        background:
                                            "#F97316",

                                        textTransform:
                                            "none",

                                        fontWeight:
                                            850,

                                        "&:hover": {
                                            background:
                                                "#FB923C",
                                        },
                                    }}
                                >
                                    {
                                        dialogSaving
                                            ? "Saving..."
                                            : dialogMode ===
                                                "edit"
                                                ? "Save Changes"
                                                : "Add Attendance"
                                    }
                                </Button>
                            )
                            : null
                        }

                    </DialogActions>

                </Dialog>


                {/* ====================================================
                    CHECK OUT DIALOG
                ==================================================== */}

                <Dialog
                    open={
                        checkoutOpen
                    }
                    onClose={
                        closeCheckout
                    }
                    fullWidth
                    maxWidth="sm"
                    PaperProps={{
                        sx: {
                            borderRadius:
                                3,

                            border:
                                "1px solid rgba(249,115,22,0.28)",

                            background:
                                "#0D1827",

                            backgroundImage:
                                "none",
                        },
                    }}
                >

                    <DialogTitle
                        sx={{
                            display:
                                "flex",

                            justifyContent:
                                "space-between",

                            alignItems:
                                "center",

                            borderBottom:
                                "1px solid rgba(148,163,184,0.11)",
                        }}
                    >

                        <Box>

                            <Typography
                                sx={{
                                    color:
                                        "#F8FAFC",

                                    fontWeight:
                                        850,

                                    fontSize:
                                        18,
                                }}
                            >
                                Check Out
                            </Typography>


                            <Typography
                                sx={{
                                    color:
                                        "#F97316",

                                    fontSize:
                                        11.5,

                                    fontWeight:
                                        750,

                                    mt:
                                        0.25,
                                }}
                            >
                                {
                                    checkoutEmployee
                                        ? `${checkoutEmployee.employee_code} • ${checkoutEmployee.full_name}`
                                        : ""
                                }
                            </Typography>

                        </Box>


                        <IconButton
                            size="small"
                            onClick={
                                closeCheckout
                            }
                            disabled={
                                checkoutSaving
                            }
                        >
                            <CloseOutlined />
                        </IconButton>

                    </DialogTitle>


                    <DialogContent
                        sx={{
                            pt:
                                "22px !important",
                        }}
                    >

                        {
                            checkoutError
                            ? (
                                <Alert
                                    severity="error"
                                    sx={{
                                        mb:
                                            2,
                                    }}
                                >
                                    {checkoutError}
                                </Alert>
                            )
                            : null
                        }


                        <Box
                            sx={{
                                display:
                                    "grid",

                                gridTemplateColumns: {
                                    xs:
                                        "1fr",
                                    sm:
                                        "repeat(3, minmax(0,1fr))",
                                },

                                gap:
                                    1.4,
                            }}
                        >

                            <TextField
                                type="time"
                                size="small"
                                label="Check Out Time"
                                value={
                                    checkoutTime
                                }
                                onChange={
                                    (
                                        event
                                    ) => {

                                        const time =
                                            event.target.value;


                                        setCheckoutTime(
                                            time
                                        );


                                        setCheckoutWorkHours(
                                            String(
                                                hoursBetween(
                                                    checkoutAttendance?.check_in
                                                    ??
                                                    null,
                                                    time
                                                )
                                            )
                                        );

                                    }
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                                sx={
                                    fieldSx
                                }
                            />


                            <TextField
                                size="small"
                                label="Actual Work"
                                value={
                                    checkoutWorkHours
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setCheckoutWorkHours(
                                            event.target.value
                                        )
                                }
                                inputProps={{
                                    inputMode:
                                        "decimal",
                                }}
                                sx={
                                    fieldSx
                                }
                            />


                            <TextField
                                size="small"
                                label="Holiday OT (Auto)"
                                value={
                                    checkoutOvertimeHours
                                }
                                disabled
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setCheckoutOvertimeHours(
                                            event.target.value
                                        )
                                }
                                inputProps={{
                                    inputMode:
                                        "decimal",
                                }}
                                sx={
                                    fieldSx
                                }
                            />

                        </Box>


                        <Box
                            sx={{
                                mt:
                                    1.5,

                                p:
                                    1.4,

                                borderRadius:
                                    2,

                                color:
                                    "#94A3B8",

                                border:
                                    "1px solid rgba(56,189,248,0.18)",

                                background:
                                    "rgba(56,189,248,0.05)",

                                fontSize:
                                    11.5,

                                lineHeight:
                                    1.55,
                            }}
                        >
                            Check In / Check Out establishes the duty span. Saved Break entries are deducted automatically to calculate Actual Work. Normal-day OT is not finalized daily; month-to-date required basic hours are fulfilled first. Friday / Paid Holiday actual work is Holiday OT.
                        </Box>

                    </DialogContent>


                    <DialogActions
                        sx={{
                            px:
                                3,

                            py:
                                1.8,

                            borderTop:
                                "1px solid rgba(148,163,184,0.11)",
                        }}
                    >

                        <Button
                            onClick={
                                closeCheckout
                            }
                            disabled={
                                checkoutSaving
                            }
                            sx={{
                                color:
                                    "#94A3B8",

                                textTransform:
                                    "none",
                            }}
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            disabled={
                                checkoutSaving
                            }
                            startIcon={
                                <LogoutOutlined />
                            }
                            onClick={
                                () =>
                                    void saveCheckout()
                            }
                            sx={{
                                minWidth:
                                    145,

                                color:
                                    "#FFF",

                                background:
                                    "#F97316",

                                textTransform:
                                    "none",

                                fontWeight:
                                    850,

                                "&:hover": {
                                    background:
                                        "#FB923C",
                                },
                            }}
                        >
                            {
                                checkoutSaving
                                    ? "Saving..."
                                    : "Confirm Check Out"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>

            </Box>

        </DashboardLayout>

    );

}
