import {
    useEffect,
    useState,
} from "react";

import {
    Alert,
    Box,
    Button,
    Checkbox,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    MenuItem,
    TextField,
    Tooltip,
    Typography,
} from "@mui/material";

import {
    AttendanceService,
    type AttendanceBreakCategory,
    type AttendanceLeaveType,
    type AttendanceMonthSummary,
} from "../../services/AttendanceService";


/* ============================================================
   SPECTRA ATTENDANCE V2 CONTROLS COMPONENT V1
   SPECTRA ATTENDANCE V2 UI CLEANUP V1
============================================================ */


type EmployeeLike = {

    id: number;

    employee_code: string;

    full_name: string;

};


type AttendanceLike = {

    id: number;

    status: string;

    check_in?: string | null;

    check_out?: string | null;

    working_hours?: number | null;

    overtime_hours?: number | null;

};


type CommonProps = {

    date: string;

    onChanged:
        () =>
            void
            |
            Promise<void>;

};


const numberValue =
    (
        value:
            unknown
    ) => {

        const result =
            Number(
                value
                ??
                0
            );


        return Number.isFinite(
            result
        )
            ? result
            : 0;

    };


const decimal =
    (
        value:
            unknown
    ) =>
        numberValue(
            value
        ).toFixed(
            2
        );


const fieldSx = {

    "& .MuiOutlinedInput-root": {

        color:
            "#E2E8F0",

        background:
            "rgba(15,23,42,0.64)",

        "& fieldset": {

            borderColor:
                "rgba(148,163,184,0.22)",

        },

        "&:hover fieldset": {

            borderColor:
                "rgba(56,189,248,0.42)",

        },

        "&.Mui-focused fieldset": {

            borderColor:
                "#38BDF8",

        },

    },

    "& .MuiInputLabel-root": {

        color:
            "#94A3B8",

    },

    "& .MuiInputLabel-root.Mui-focused": {

        color:
            "#38BDF8",

    },

};


const dialogPaperSx = {

    borderRadius:
        3,

    border:
        "1px solid rgba(148,163,184,0.17)",

    background:
        "#0D1827",

    backgroundImage:
        "none",

    overflow:
        "hidden",

};


export function AttendanceV2DayToolbar(
    {
        date,
        onChanged,
    }:
        CommonProps
) {

    const [
        calendar,
        setCalendar,
    ] =
        useState<any>(
            null
        );


    const [
        holidayName,
        setHolidayName,
    ] =
        useState(
            ""
        );


    const [
        busy,
        setBusy,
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


    const load =
        async () => {

            try {

                const result =
                    await AttendanceService
                        .v2CalendarDay(
                            date
                        );


                setCalendar(
                    result
                );


                if (
                    result
                        ?.special_holiday_record
                        ?.holiday_name
                ) {

                    setHolidayName(
                        String(
                            result
                                .special_holiday_record
                                .holiday_name
                        )
                    );

                }
                else {

                    setHolidayName(
                        ""
                    );

                }


                return result;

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
                        : "Holiday information could not be loaded."
                );


                return null;

            }

        };


    useEffect(
        () => {

            void load();

        },
        [
            date,
        ]
    );


    const toggleHoliday =
        async (
            checked:
                boolean
        ) => {

            if (
                calendar
                    ?.weekly_holiday
            ) {

                return;

            }


            setBusy(
                true
            );

            setError(
                ""
            );


            try {

                await AttendanceService
                    .v2SetHoliday(
                        date,
                        checked,
                        checked
                            ? (
                                holidayName.trim()
                                ||
                                "Paid Holiday"
                            )
                            : undefined
                    );


                await load();


                await Promise.resolve(
                    onChanged()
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
                        : "Holiday could not be updated."
                );

            }
            finally {

                setBusy(
                    false
                );

            }

        };


    const saveHolidayName =
        async () => {

            if (
                !calendar
                    ?.special_holiday
            ) {

                return;

            }


            setBusy(
                true
            );

            setError(
                ""
            );


            try {

                await AttendanceService
                    .v2SetHoliday(
                        date,
                        true,
                        holidayName.trim()
                        ||
                        "Paid Holiday"
                    );


                await load();


                await Promise.resolve(
                    onChanged()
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
                        : "Holiday name could not be saved."
                );

            }
            finally {

                setBusy(
                    false
                );

            }

        };


    const paidHoliday =
        Boolean(
            calendar
                ?.paid_holiday
        );


    const weeklyHoliday =
        Boolean(
            calendar
                ?.weekly_holiday
        );


    const specialHoliday =
        Boolean(
            calendar
                ?.special_holiday
        );


    return (

        <Box
            sx={{
                px:
                    2,

                py:
                    1.4,

                display:
                    "flex",

                alignItems:
                    "center",

                flexWrap:
                    "wrap",

                gap:
                    1.2,

                borderBottom:
                    "1px solid rgba(148,163,184,0.10)",

                background:
                    paidHoliday
                        ? "rgba(249,115,22,0.055)"
                        : "rgba(56,189,248,0.025)",
            }}
        >

            <Box
                sx={{
                    display:
                        "flex",

                    alignItems:
                        "center",

                    minHeight:
                        36,

                    pr:
                        0.5,
                }}
            >

                <Checkbox
                    size="small"
                    checked={
                        paidHoliday
                    }
                    disabled={
                        busy
                        ||
                        weeklyHoliday
                    }
                    onChange={
                        (
                            event
                        ) =>
                            void toggleHoliday(
                                event.target.checked
                            )
                    }
                    sx={{
                        color:
                            "#F97316",

                        "&.Mui-checked": {

                            color:
                                "#F97316",

                        },
                    }}
                />

                <Typography
                    sx={{
                        color:
                            "#E2E8F0",

                        fontSize:
                            12,

                        fontWeight:
                            800,
                    }}
                >
                    {
                        weeklyHoliday
                            ? "Friday Weekly Holiday"
                            : "Special Paid Holiday"
                    }
                </Typography>

            </Box>


            {
                weeklyHoliday
                ? (
                    <Chip
                        size="small"
                        label="Full Salary • Work = Holiday OT"
                        sx={{
                            color:
                                "#FDBA74",

                            background:
                                "rgba(249,115,22,0.11)",

                            border:
                                "1px solid rgba(249,115,22,0.24)",

                            fontWeight:
                                800,
                        }}
                    />
                )
                : null
            }


            {
                !weeklyHoliday
                &&
                specialHoliday
                ? (
                    <>

                        <TextField
                            size="small"
                            label="Holiday Name"
                            value={
                                holidayName
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setHolidayName(
                                        event.target.value
                                    )
                            }
                            disabled={
                                busy
                            }
                            placeholder="Eid / Puja / Victory Day"
                            sx={{
                                ...fieldSx,

                                minWidth:
                                    250,
                            }}
                        />


                        <Button
                            size="small"
                            variant="outlined"
                            disabled={
                                busy
                            }
                            onClick={
                                () =>
                                    void saveHolidayName()
                            }
                            sx={{
                                color:
                                    "#FDBA74",

                                borderColor:
                                    "rgba(249,115,22,0.45)",

                                textTransform:
                                    "none",

                                fontWeight:
                                    800,
                            }}
                        >
                            Save Holiday
                        </Button>

                    </>
                )
                : null
            }


            {
                paidHoliday
                ? (
                    <Typography
                        sx={{
                            color:
                                "#94A3B8",

                            fontSize:
                                11.5,

                            ml: {
                                md:
                                    "auto",
                            },
                        }}
                    >
                        No Breakfast Allowance • No Namaz Bonus • All actual work = OT
                    </Typography>
                )
                : (
                    <Typography
                        sx={{
                            color:
                                "#64748B",

                            fontSize:
                                11.5,

                            ml: {
                                md:
                                    "auto",
                            },
                        }}
                    >
                        Normal duty: monthly required hours are calculated before OT.
                    </Typography>
                )
            }


            {
                error
                    ? (
                        <Alert
                            severity="error"
                            sx={{
                                width:
                                    "100%",

                                py:
                                    0,
                            }}
                        >
                            {error}
                        </Alert>
                    )
                    : null
            }

        </Box>

    );

}


type RowToolsProps =
    CommonProps
    &
    {

        employee:
            EmployeeLike;

        row:
            AttendanceLike
            |
            null;

    };


export function AttendanceV2RowTools(
    {
        employee,
        row,
        date,
        onChanged,
    }:
        RowToolsProps
) {

    const [
        calendar,
        setCalendar,
    ] =
        useState<any>(
            null
        );


    const [
        dayContext,
        setDayContext,
    ] =
        useState<any>(
            null
        );


    const [
        absentChecked,
        setAbsentChecked,
    ] =
        useState(
            row?.status ===
            "Absent"
        );


    const [
        busy,
        setBusy,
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


    const [
        breakOpen,
        setBreakOpen,
    ] =
        useState(
            false
        );


    const [
        breakCategory,
        setBreakCategory,
    ] =
        useState<AttendanceBreakCategory>(
            "Other"
        );


    const [
        breakStart,
        setBreakStart,
    ] =
        useState(
            ""
        );


    const [
        breakEnd,
        setBreakEnd,
    ] =
        useState(
            ""
        );


    const [
        breakDuration,
        setBreakDuration,
    ] =
        useState(
            ""
        );


    const [
        breakNotes,
        setBreakNotes,
    ] =
        useState(
            ""
        );


    const [
        breakSaving,
        setBreakSaving,
    ] =
        useState(
            false
        );


    const [
        leaveOpen,
        setLeaveOpen,
    ] =
        useState(
            false
        );


    const [
        leaveType,
        setLeaveType,
    ] =
        useState<AttendanceLeaveType>(
            "Paid"
        );


    const [
        leaveReason,
        setLeaveReason,
    ] =
        useState(
            ""
        );


    const [
        leaveNotes,
        setLeaveNotes,
    ] =
        useState(
            ""
        );


    const [
        application,
        setApplication,
    ] =
        useState<
            {
                name: string;
                path: string;
            }
            |
            null
        >(
            null
        );


    const [
        leaveSaving,
        setLeaveSaving,
    ] =
        useState(
            false
        );


    const [
        monthOpen,
        setMonthOpen,
    ] =
        useState(
            false
        );


    const [
        monthLoading,
        setMonthLoading,
    ] =
        useState(
            false
        );


    const [
        monthSummary,
        setMonthSummary,
    ] =
        useState<
            AttendanceMonthSummary
            |
            null
        >(
            null
        );


    useEffect(
        () => {

            setAbsentChecked(
                row?.status ===
                "Absent"
            );

        },
        [
            row?.status,
        ]
    );


    const refreshContext =
        async () => {

            const results =
                await Promise.all([
                    AttendanceService
                        .v2CalendarDay(
                            date
                        ),

                    AttendanceService
                        .v2DayContext(
                            employee.id,
                            date
                        ),
                ]);


            setCalendar(
                results[0]
            );


            setDayContext(
                results[1]
            );


            return {
                calendarResult:
                    results[0],

                dayResult:
                    results[1],
            };

        };


    useEffect(
        () => {

            void refreshContext()
                .catch(
                    (
                        cause
                    ) => {

                        console.error(
                            cause
                        );

                    }
                );

        },
        [
            employee.id,
            date,
            row?.id,
            row?.status,
        ]
    );


    const holiday =
        Boolean(
            calendar
                ?.paid_holiday
        );


    const leave =
        dayContext
            ?.leave
        ??
        null;


    const dutyEligible =
        Boolean(
            row
        )
        &&
        (
            row?.status ===
                "Present"
            ||
            row?.status ===
                "Late"
            ||
            row?.status ===
                "Half Day"
        );


    const setAbsent =
        async (
            checked:
                boolean
        ) => {

            if (
                holiday
            ) {

                setError(
                    "Paid Holiday cannot be marked Absent."
                );

                return;

            }


            setBusy(
                true
            );

            setError(
                ""
            );


            try {

                await AttendanceService
                    .v2SetAbsent(
                        employee.id,
                        date,
                        checked
                    );


                setAbsentChecked(
                    checked
                );


                await Promise.resolve(
                    onChanged()
                );


                await refreshContext();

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
                        : "Absent status could not be updated."
                );

            }
            finally {

                setBusy(
                    false
                );

            }

        };


    const openBreak =
        async () => {

            setError(
                ""
            );


            try {

                await refreshContext();


                setBreakCategory(
                    "Other"
                );

                setBreakStart(
                    ""
                );

                setBreakEnd(
                    ""
                );

                setBreakDuration(
                    ""
                );

                setBreakNotes(
                    ""
                );

                setBreakOpen(
                    true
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
                        : "Break information could not be loaded."
                );

            }

        };


    const saveBreak =
        async () => {

            if (
                !row
            ) {

                return;

            }


            const manualDurationMinutes =
                numberValue(
                    breakDuration
                );


            const hasStartEnd =
                Boolean(
                    breakStart
                )
                &&
                Boolean(
                    breakEnd
                );


            if (
                !hasStartEnd
                &&
                manualDurationMinutes <=
                    0
            ) {

                setError(
                    "Enter Break Start + End, or enter Break Duration in minutes."
                );

                return;

            }


            setBreakSaving(
                true
            );

            setError(
                ""
            );


            try {

                await AttendanceService
                    .v2AddBreak({
                        attendance_id:
                            row.id,

                        employee_id:
                            employee.id,

                        date,

                        category:
                            breakCategory,

                        start_time:
                            breakStart
                            ||
                            null,

                        end_time:
                            breakEnd
                            ||
                            null,

                        duration_hours:
                            hasStartEnd
                                ? null
                                : (
                                    manualDurationMinutes
                                    /
                                    60
                                ),

                        notes:
                            breakNotes.trim()
                            ||
                            null,
                    });


                await Promise.resolve(
                    onChanged()
                );


                await refreshContext();


                setBreakStart(
                    ""
                );

                setBreakEnd(
                    ""
                );

                setBreakDuration(
                    ""
                );

                setBreakNotes(
                    ""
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
                        : "Break could not be saved."
                );

            }
            finally {

                setBreakSaving(
                    false
                );

            }

        };


    const deleteBreak =
        async (
            id:
                number
        ) => {

            setBreakSaving(
                true
            );

            setError(
                ""
            );


            try {

                await AttendanceService
                    .v2DeleteBreak(
                        id
                    );


                await Promise.resolve(
                    onChanged()
                );


                await refreshContext();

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
                        : "Break could not be removed."
                );

            }
            finally {

                setBreakSaving(
                    false
                );

            }

        };


    const openLeave =
        async () => {

            if (
                holiday
            ) {

                setError(
                    "This date is already a Paid Holiday."
                );

                return;

            }


            setError(
                ""
            );


            try {

                const result =
                    await refreshContext();


                const currentLeave =
                    result
                        .dayResult
                        ?.leave;


                setLeaveType(
                    currentLeave
                        ?.leave_type ===
                        "Unpaid"
                            ? "Unpaid"
                            : "Paid"
                );


                setLeaveReason(
                    String(
                        currentLeave
                            ?.reason
                        ??
                        ""
                    )
                );


                setLeaveNotes(
                    String(
                        currentLeave
                            ?.notes
                        ??
                        ""
                    )
                );


                if (
                    currentLeave
                        ?.application_path
                ) {

                    setApplication({
                        name:
                            String(
                                currentLeave
                                    .application_name
                                ??
                                "Application"
                            ),

                        path:
                            String(
                                currentLeave
                                    .application_path
                            ),
                    });

                }
                else {

                    setApplication(
                        null
                    );

                }


                setLeaveOpen(
                    true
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
                        : "Leave information could not be loaded."
                );

            }

        };


    const uploadApplication =
        async () => {

            setLeaveSaving(
                true
            );

            setError(
                ""
            );


            try {

                const uploaded =
                    await AttendanceService
                        .v2UploadLeaveApplication(
                            employee.id,
                            date
                        );


                if (
                    uploaded
                ) {

                    setApplication(
                        uploaded
                    );

                }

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
                        : "Application could not be uploaded."
                );

            }
            finally {

                setLeaveSaving(
                    false
                );

            }

        };


    const saveLeave =
        async () => {

            setLeaveSaving(
                true
            );

            setError(
                ""
            );


            try {

                await AttendanceService
                    .v2SetLeave({
                        employee_id:
                            employee.id,

                        date,

                        leave_type:
                            leaveType,

                        reason:
                            leaveReason.trim()
                            ||
                            null,

                        notes:
                            leaveNotes.trim()
                            ||
                            null,

                        application_name:
                            application
                                ?.name
                            ??
                            null,

                        application_path:
                            application
                                ?.path
                            ??
                            null,
                    });


                setLeaveOpen(
                    false
                );


                await Promise.resolve(
                    onChanged()
                );


                await refreshContext();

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
                        : "Leave could not be saved."
                );

            }
            finally {

                setLeaveSaving(
                    false
                );

            }

        };


    const clearLeave =
        async () => {

            setLeaveSaving(
                true
            );

            setError(
                ""
            );


            try {

                await AttendanceService
                    .v2ClearLeave(
                        employee.id,
                        date
                    );


                setLeaveOpen(
                    false
                );


                await Promise.resolve(
                    onChanged()
                );


                await refreshContext();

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
                        : "Leave could not be cleared."
                );

            }
            finally {

                setLeaveSaving(
                    false
                );

            }

        };


    const openMonthSummary =
        async () => {

            const parts =
                date.split(
                    "-"
                );


            const year =
                Number(
                    parts[0]
                );


            const month =
                Number(
                    parts[1]
                );


            setMonthOpen(
                true
            );

            setMonthLoading(
                true
            );

            setError(
                ""
            );


            try {

                const result =
                    await AttendanceService
                        .v2MonthSummary(
                            employee.id,
                            year,
                            month,
                            date
                        );


                setMonthSummary(
                    result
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
                        : "Monthly hours could not be calculated."
                );

            }
            finally {

                setMonthLoading(
                    false
                );

            }

        };


    const summaryItems =
        monthSummary
            ? [
                [
                    "Required Hours",
                    `${decimal(
                        monthSummary
                            .required_basic_hours
                    )}h`,
                ],

                [
                    "Actual Normal",
                    `${decimal(
                        monthSummary
                            .actual_normal_hours
                    )}h`,
                ],

                [
                    "Shortage",
                    `${decimal(
                        monthSummary
                            .basic_hours_shortage
                    )}h`,
                ],

                [
                    "Normal Excess",
                    `${decimal(
                        monthSummary
                            .normal_excess_hours
                    )}h`,
                ],

                [
                    "Holiday OT",
                    `${decimal(
                        monthSummary
                            .holiday_ot_hours
                    )}h`,
                ],

                [
                    "Final OT",
                    `${decimal(
                        monthSummary
                            .final_ot_hours
                    )}h`,
                ],

                [
                    "Total Break",
                    `${decimal(
                        monthSummary
                            .total_break_hours
                    )}h`,
                ],

                [
                    "Paid Leave",
                    `${monthSummary
                        .paid_leave_days} day`,
                ],

                [
                    "Unpaid Leave",
                    `${monthSummary
                        .unpaid_leave_days} day`,
                ],

                [
                    "Absent",
                    `${monthSummary
                        .absent_days} day`,
                ],

                [
                    "Friday Holiday",
                    `${monthSummary
                        .friday_holidays} day`,
                ],

                [
                    "Special Holiday",
                    `${monthSummary
                        .special_holidays} day`,
                ],
            ]
            : [];


    return (

        <>

            <Box
                sx={{
                    display:
                        "inline-flex",

                    alignItems:
                        "center",

                    gap:
                        0.45,

                    mr:
                        0.75,
                }}
            >

                <Tooltip
                    title={
                        holiday
                            ? "Paid Holiday cannot be Absent"
                            : "Mark Absent"
                    }
                >

                    <Box
                        sx={{
                            display:
                                "inline-flex",

                            alignItems:
                                "center",

                            px:
                                0.3,

                            borderRadius:
                                1.2,

                            border:
                                absentChecked
                                    ? "1px solid rgba(239,68,68,0.55)"
                                    : "1px solid rgba(148,163,184,0.16)",

                            background:
                                absentChecked
                                    ? "rgba(239,68,68,0.08)"
                                    : "transparent",
                        }}
                    >

                        <Checkbox
                            size="small"
                            checked={
                                absentChecked
                            }
                            disabled={
                                busy
                                ||
                                holiday
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    void setAbsent(
                                        event.target.checked
                                    )
                            }
                            sx={{
                                p:
                                    0.35,

                                color:
                                    "#EF4444",

                                "&.Mui-checked": {

                                    color:
                                        "#EF4444",

                                },
                            }}
                        />

                        <Typography
                            component="span"
                            sx={{
                                pr:
                                    0.5,

                                color:
                                    absentChecked
                                        ? "#FCA5A5"
                                        : "#94A3B8",

                                fontSize:
                                    9.5,

                                fontWeight:
                                    850,
                            }}
                        >
                            Absent
                        </Typography>

                    </Box>

                </Tooltip>


                <Tooltip
                    title={
                        dutyEligible
                            ? "Break Ledger"
                            : "Break requires Present / Late / Half Day attendance"
                    }
                >

                    <span>

                        <Button
                            size="small"
                            disabled={
                                !dutyEligible
                                ||
                                busy
                            }
                            onClick={
                                () =>
                                    void openBreak()
                            }
                            sx={{
                                minWidth:
                                    46,

                                px:
                                    0.8,

                                color:
                                    "#38BDF8",

                                border:
                                    "1px solid rgba(56,189,248,0.30)",

                                textTransform:
                                    "none",

                                fontSize:
                                    9.5,

                                fontWeight:
                                    850,
                            }}
                        >
                            Break
                        </Button>

                    </span>

                </Tooltip>


                <Button
                    size="small"
                    disabled={
                        holiday
                        ||
                        busy
                    }
                    onClick={
                        () =>
                            void openLeave()
                    }
                    sx={{
                        minWidth:
                            44,

                        px:
                            0.8,

                        color:
                            leave
                                ? "#C4B5FD"
                                : "#A78BFA",

                        border:
                            leave
                                ? "1px solid rgba(167,139,250,0.58)"
                                : "1px solid rgba(167,139,250,0.28)",

                        background:
                            leave
                                ? "rgba(139,92,246,0.08)"
                                : "transparent",

                        textTransform:
                            "none",

                        fontSize:
                            9.5,

                        fontWeight:
                            850,
                    }}
                >
                    {
                        leave
                            ? "Leave ✓"
                            : "Leave"
                    }
                </Button>


                <Button
                    size="small"
                    onClick={
                        () =>
                            void openMonthSummary()
                    }
                    sx={{
                        minWidth:
                            48,

                        px:
                            0.8,

                        color:
                            "#FDBA74",

                        border:
                            "1px solid rgba(249,115,22,0.30)",

                        textTransform:
                            "none",

                        fontSize:
                            9.5,

                        fontWeight:
                            850,
                    }}
                >
                    Hours
                </Button>

            </Box>


            {
                error
                    ? (
                        <Tooltip
                            title={
                                error
                            }
                            arrow
                            placement="top"
                        >
                            <Typography
                                sx={{
                                    mt:
                                        0.6,

                                    color:
                                        "#FCA5A5",

                                    fontSize:
                                        9.5,

                                    fontWeight:
                                        750,

                                    maxWidth:
                                        110,

                                    overflow:
                                        "hidden",

                                    textOverflow:
                                        "ellipsis",

                                    whiteSpace:
                                        "nowrap",

                                    cursor:
                                        "help",
                                }}
                            >
                                {error}
                            </Typography>
                        </Tooltip>
                    )
                    : null
            }


            {/* =====================================================
                BREAK LEDGER
            ===================================================== */}

            <Dialog
                open={
                    breakOpen
                }
                onClose={
                    () =>
                        setBreakOpen(
                            false
                        )
                }
                fullWidth
                maxWidth="md"
                PaperProps={{
                    sx:
                        dialogPaperSx,
                }}
            >

                <DialogTitle
                    sx={{
                        color:
                            "#F8FAFC",

                        borderBottom:
                            "1px solid rgba(148,163,184,0.11)",

                        fontWeight:
                            850,
                    }}
                >
                    Break Ledger

                    <Typography
                        sx={{
                            mt:
                                0.4,

                            color:
                                "#38BDF8",

                            fontSize:
                                11.5,

                            fontWeight:
                                750,
                        }}
                    >
                        {employee.employee_code} • {employee.full_name} • {date}
                    </Typography>

                </DialogTitle>


                <DialogContent
                    sx={{
                        pt:
                            "22px !important",
                    }}
                >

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


                    <Box
                        sx={{
                            display:
                                "grid",

                            gridTemplateColumns: {
                                xs:
                                    "1fr",

                                md:
                                    "repeat(4,minmax(0,1fr))",
                            },

                            gap:
                                1.2,
                        }}
                    >

                        <TextField
                            select
                            size="small"
                            label="Break Type"
                            value={
                                breakCategory
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setBreakCategory(
                                        event.target.value as AttendanceBreakCategory
                                    )
                            }
                            sx={
                                fieldSx
                            }
                        >

                            {
                                [
                                    "Breakfast",
                                    "Lunch",
                                    "Prayer",
                                    "Washroom",
                                    "Other",
                                ].map(
                                    (
                                        item
                                    ) => (

                                        <MenuItem
                                            key={
                                                item
                                            }
                                            value={
                                                item
                                            }
                                        >
                                            {item}
                                        </MenuItem>

                                    )
                                )
                            }

                        </TextField>


                        <TextField
                            type="time"
                            size="small"
                            label="Break Start"
                            value={
                                breakStart
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setBreakStart(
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
                            type="time"
                            size="small"
                            label="Break End"
                            value={
                                breakEnd
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setBreakEnd(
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
                            size="small"
                            label="Duration Minutes"
                            value={
                                breakDuration
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setBreakDuration(
                                        event.target.value
                                    )
                            }
                            placeholder="e.g. 30"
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
                                breakNotes
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setBreakNotes(
                                        event.target.value
                                    )
                            }
                            sx={{
                                ...fieldSx,

                                gridColumn: {
                                    md:
                                        "1 / 4",
                                },
                            }}
                        />


                        <Button
                            variant="contained"
                            disabled={
                                breakSaving
                            }
                            onClick={
                                () =>
                                    void saveBreak()
                            }
                            sx={{
                                color:
                                    "#07131F",

                                background:
                                    "#38BDF8",

                                textTransform:
                                    "none",

                                fontWeight:
                                    850,
                            }}
                        >
                            {
                                breakSaving
                                    ? "Saving..."
                                    : "Add Break"
                            }
                        </Button>

                    </Box>


                    <Box
                        sx={{
                            mt:
                                2,

                            display:
                                "grid",

                            gridTemplateColumns: {
                                xs:
                                    "repeat(2,minmax(0,1fr))",

                                md:
                                    "repeat(4,minmax(0,1fr))",
                            },

                            gap:
                                1,
                        }}
                    >

                        {
                            [
                                [
                                    "Duty Span",
                                    `${decimal(
                                        dayContext
                                            ?.span_hours
                                    )}h`,
                                ],

                                [
                                    "Total Break",
                                    `${decimal(
                                        dayContext
                                            ?.total_break_hours
                                    )}h`,
                                ],

                                [
                                    "Actual Work",
                                    `${decimal(
                                        dayContext
                                            ?.actual_work_hours
                                    )}h`,
                                ],

                                [
                                    "Break Allowance",
                                    "3.00h",
                                ],
                            ].map(
                                (
                                    item
                                ) => (

                                    <Box
                                        key={
                                            item[0]
                                        }
                                        sx={{
                                            p:
                                                1.2,

                                            borderRadius:
                                                2,

                                            border:
                                                "1px solid rgba(148,163,184,0.13)",

                                            background:
                                                "rgba(15,23,42,0.48)",
                                        }}
                                    >

                                        <Typography
                                            sx={{
                                                color:
                                                    "#64748B",

                                                fontSize:
                                                    9.5,

                                                fontWeight:
                                                    800,
                                            }}
                                        >
                                            {item[0]}
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    0.2,

                                                color:
                                                    "#E2E8F0",

                                                fontSize:
                                                    15,

                                                fontWeight:
                                                    900,
                                            }}
                                        >
                                            {item[1]}
                                        </Typography>

                                    </Box>

                                )
                            )
                        }

                    </Box>


                    {
                        dayContext
                            ?.break_over_allowance
                            ? (
                                <Alert
                                    severity="warning"
                                    sx={{
                                        mt:
                                            1.5,
                                    }}
                                >
                                    Total break is above the normal 3-hour allowance.
                                </Alert>
                            )
                            : null
                    }


                    <Box
                        sx={{
                            mt:
                                2,

                            display:
                                "grid",

                            gap:
                                0.8,
                        }}
                    >

                        {
                            (
                                dayContext
                                    ?.breaks
                                ??
                                []
                            ).length ===
                                0
                                ? (
                                    <Typography
                                        sx={{
                                            color:
                                                "#64748B",

                                            fontSize:
                                                11,
                                        }}
                                    >
                                        No break entries yet.
                                    </Typography>
                                )
                                : (
                                    (
                                        dayContext
                                            ?.breaks
                                        ??
                                        []
                                    ).map(
                                        (
                                            item:
                                                any
                                        ) => (

                                            <Box
                                                key={
                                                    item.id
                                                }
                                                sx={{
                                                    p:
                                                        1,

                                                    display:
                                                        "flex",

                                                    alignItems:
                                                        "center",

                                                    gap:
                                                        1,

                                                    borderRadius:
                                                        1.5,

                                                    border:
                                                        "1px solid rgba(148,163,184,0.12)",
                                                }}
                                            >

                                                <Chip
                                                    size="small"
                                                    label={
                                                        item.category
                                                    }
                                                    sx={{
                                                        color:
                                                            "#BAE6FD",

                                                        background:
                                                            "rgba(14,165,233,0.10)",
                                                    }}
                                                />


                                                <Typography
                                                    sx={{
                                                        color:
                                                            "#CBD5E1",

                                                        fontSize:
                                                            11,

                                                        flex:
                                                            1,
                                                    }}
                                                >
                                                    {
                                                        item.start_time
                                                        &&
                                                        item.end_time
                                                            ? `${item.start_time} - ${item.end_time}`
                                                            : "Duration Entry"
                                                    }

                                                    {" • "}

                                                    {Math.round(numberValue(item.duration_hours) * 60)} min
                                                </Typography>


                                                <Button
                                                    size="small"
                                                    disabled={
                                                        breakSaving
                                                    }
                                                    onClick={
                                                        () =>
                                                            void deleteBreak(
                                                                Number(
                                                                    item.id
                                                                )
                                                            )
                                                    }
                                                    sx={{
                                                        color:
                                                            "#FCA5A5",

                                                        textTransform:
                                                            "none",

                                                        fontWeight:
                                                            800,
                                                    }}
                                                >
                                                    Remove
                                                </Button>

                                            </Box>

                                        )
                                    )
                                )
                        }

                    </Box>

                </DialogContent>


                <DialogActions>

                    <Button
                        onClick={
                            () =>
                                setBreakOpen(
                                    false
                                )
                        }
                        sx={{
                            color:
                                "#94A3B8",

                            textTransform:
                                "none",
                        }}
                    >
                        Close
                    </Button>

                </DialogActions>

            </Dialog>


            {/* =====================================================
                LEAVE
            ===================================================== */}

            <Dialog
                open={
                    leaveOpen
                }
                onClose={
                    () =>
                        setLeaveOpen(
                            false
                        )
                }
                fullWidth
                maxWidth="sm"
                PaperProps={{
                    sx:
                        dialogPaperSx,
                }}
            >

                <DialogTitle
                    sx={{
                        color:
                            "#F8FAFC",

                        borderBottom:
                            "1px solid rgba(148,163,184,0.11)",

                        fontWeight:
                            850,
                    }}
                >
                    Leave Entry

                    <Typography
                        sx={{
                            mt:
                                0.4,

                            color:
                                "#A78BFA",

                            fontSize:
                                11.5,

                            fontWeight:
                                750,
                        }}
                    >
                        {employee.employee_code} • {employee.full_name} • {date}
                    </Typography>

                </DialogTitle>


                <DialogContent
                    sx={{
                        pt:
                            "22px !important",

                        display:
                            "grid",

                        gap:
                            1.4,
                    }}
                >

                    {
                        error
                            ? (
                                <Alert
                                    severity="error"
                                >
                                    {error}
                                </Alert>
                            )
                            : null
                    }


                    <TextField
                        select
                        size="small"
                        label="Leave Type"
                        value={
                            leaveType
                        }
                        onChange={
                            (
                                event
                            ) =>
                                setLeaveType(
                                    event.target.value as AttendanceLeaveType
                                )
                        }
                        sx={
                            fieldSx
                        }
                    >

                        <MenuItem value="Paid">
                            Paid Leave
                        </MenuItem>

                        <MenuItem value="Unpaid">
                            Unpaid Leave
                        </MenuItem>

                    </TextField>


                    <TextField
                        size="small"
                        label="Reason"
                        value={
                            leaveReason
                        }
                        onChange={
                            (
                                event
                            ) =>
                                setLeaveReason(
                                    event.target.value
                                )
                        }
                        sx={
                            fieldSx
                        }
                    />


                    <TextField
                        size="small"
                        label="Notes"
                        value={
                            leaveNotes
                        }
                        onChange={
                            (
                                event
                            ) =>
                                setLeaveNotes(
                                    event.target.value
                                )
                        }
                        multiline
                        minRows={2}
                        sx={
                            fieldSx
                        }
                    />


                    <Box
                        sx={{
                            p:
                                1.2,

                            borderRadius:
                                2,

                            border:
                                "1px dashed rgba(167,139,250,0.35)",

                            background:
                                "rgba(139,92,246,0.04)",
                        }}
                    >

                        <Button
                            size="small"
                            variant="outlined"
                            disabled={
                                leaveSaving
                            }
                            onClick={
                                () =>
                                    void uploadApplication()
                            }
                            sx={{
                                color:
                                    "#C4B5FD",

                                borderColor:
                                    "rgba(167,139,250,0.42)",

                                textTransform:
                                    "none",

                                fontWeight:
                                    850,
                            }}
                        >
                            Upload Application
                        </Button>


                        <Typography
                            sx={{
                                mt:
                                    0.8,

                                color:
                                    application
                                        ? "#C4B5FD"
                                        : "#64748B",

                                fontSize:
                                    10.5,

                                wordBreak:
                                    "break-word",
                            }}
                        >
                            {
                                application
                                    ? application.name
                                    : "PDF / JPG / PNG / DOC / DOCX"
                            }
                        </Typography>

                    </Box>


                    <Alert
                        severity={
                            leaveType ===
                                "Paid"
                                ? "info"
                                : "warning"
                        }
                    >
                        {
                            leaveType ===
                                "Paid"
                                ? "Paid Leave reduces monthly required working hours for this date."
                                : "Unpaid Leave keeps the required-hour target and is tracked separately from unauthorized Absent."
                        }
                    </Alert>

                </DialogContent>


                <DialogActions
                    sx={{
                        px:
                            3,

                        pt:
                            1.6,

                        pb:
                            2.5,

                        gap:
                            1,

                        borderTop:
                            "1px solid rgba(148,163,184,0.11)",

                        background:
                            "rgba(8,17,29,0.28)",
                    }}
                >

                    {
                        leave
                            ? (
                                <Button
                                    disabled={
                                        leaveSaving
                                    }
                                    onClick={
                                        () =>
                                            void clearLeave()
                                    }
                                    sx={{
                                        mr:
                                            "auto",

                                        color:
                                            "#FCA5A5",

                                        textTransform:
                                            "none",

                                        fontWeight:
                                            800,
                                    }}
                                >
                                    Clear Leave
                                </Button>
                            )
                            : null
                    }


                    <Button
                        disabled={
                            leaveSaving
                        }
                        onClick={
                            () =>
                                setLeaveOpen(
                                    false
                                )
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
                            leaveSaving
                        }
                        onClick={
                            () =>
                                void saveLeave()
                        }
                        sx={{
                            color:
                                "#FFF",

                            background:
                                "#7C3AED",

                            textTransform:
                                "none",

                            fontWeight:
                                850,

                            borderRadius:
                                2,
                        }}
                    >
                        {
                            leaveSaving
                                ? "Saving..."
                                : "Save Leave"
                        }
                    </Button>

                </DialogActions>

            </Dialog>


            {/* =====================================================
                MONTH-TO-DATE HOURS
            ===================================================== */}

            <Dialog
                open={
                    monthOpen
                }
                onClose={
                    () =>
                        setMonthOpen(
                            false
                        )
                }
                fullWidth
                maxWidth="md"
                PaperProps={{
                    sx:
                        dialogPaperSx,
                }}
            >

                <DialogTitle
                    sx={{
                        color:
                            "#F8FAFC",

                        borderBottom:
                            "1px solid rgba(148,163,184,0.11)",

                        fontWeight:
                            850,
                    }}
                >
                    Monthly Hours & OT

                    <Typography
                        sx={{
                            mt:
                                0.4,

                            color:
                                "#F97316",

                            fontSize:
                                11.5,

                            fontWeight:
                                750,
                        }}
                    >
                        {employee.employee_code} • {employee.full_name} • Through {date}
                    </Typography>

                </DialogTitle>


                <DialogContent
                    sx={{
                        pt:
                            "22px !important",
                    }}
                >

                    {
                        monthLoading
                            ? (
                                <Typography
                                    sx={{
                                        color:
                                            "#94A3B8",
                                    }}
                                >
                                    Calculating monthly hours...
                                </Typography>
                            )
                            : null
                    }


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


                    {
                        monthSummary
                            ? (
                                <>

                                    <Box
                                        sx={{
                                            display:
                                                "grid",

                                            gridTemplateColumns: {
                                                xs:
                                                    "repeat(2,minmax(0,1fr))",

                                                md:
                                                    "repeat(4,minmax(0,1fr))",
                                            },

                                            gap:
                                                1.1,
                                        }}
                                    >

                                        {
                                            summaryItems.map(
                                                (
                                                    item
                                                ) => (

                                                    <Box
                                                        key={
                                                            item[0]
                                                        }
                                                        sx={{
                                                            p:
                                                                1.3,

                                                            borderRadius:
                                                                2,

                                                            border:
                                                                item[0] ===
                                                                    "Final OT"
                                                                    ? "1px solid rgba(249,115,22,0.40)"
                                                                    : "1px solid rgba(148,163,184,0.13)",

                                                            background:
                                                                item[0] ===
                                                                    "Final OT"
                                                                    ? "rgba(249,115,22,0.07)"
                                                                    : "rgba(15,23,42,0.48)",
                                                        }}
                                                    >

                                                        <Typography
                                                            sx={{
                                                                color:
                                                                    "#64748B",

                                                                fontSize:
                                                                    9.5,

                                                                fontWeight:
                                                                    800,
                                                            }}
                                                        >
                                                            {item[0]}
                                                        </Typography>


                                                        <Typography
                                                            sx={{
                                                                mt:
                                                                    0.25,

                                                                color:
                                                                    item[0] ===
                                                                        "Final OT"
                                                                        ? "#FDBA74"
                                                                        : "#E2E8F0",

                                                                fontSize:
                                                                    16,

                                                                fontWeight:
                                                                    900,
                                                            }}
                                                        >
                                                            {item[1]}
                                                        </Typography>

                                                    </Box>

                                                )
                                            )
                                        }

                                    </Box>


                                    <Alert
                                        severity="info"
                                        sx={{
                                            mt:
                                                2,
                                        }}
                                    >
                                        Normal-day OT is calculated only after monthly required basic hours are fulfilled. Friday and Special Holiday work is added separately as Holiday OT.
                                    </Alert>

                                </>
                            )
                            : null
                    }

                </DialogContent>


                <DialogActions>

                    <Button
                        onClick={
                            () =>
                                setMonthOpen(
                                    false
                                )
                        }
                        sx={{
                            color:
                                "#94A3B8",

                            textTransform:
                                "none",
                        }}
                    >
                        Close
                    </Button>

                </DialogActions>

            </Dialog>

        </>

    );

}