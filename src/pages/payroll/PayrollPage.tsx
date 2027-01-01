/* SPECTRA PAYROLL TRUE PAYMENT KPI V18 */
/* SPECTRA PAYROLL PAYMENT SHELL V17 */
/* SPECTRA PAYROLL PHASE 3A FILTER + BULK SELECTION V1 */
/* SPECTRA PAYROLL MANAGEMENT PHASE 2A FINALIZE + HISTORY V1 */
/* ============================================================
   SPECTRA PAYROLL MANAGEMENT PAGE V1
============================================================ */

import "../../styles/spectra-payment-kpi-unified.css";
import "../../styles/payments.css";
import "../../styles/payroll-policy.css";
import {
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

import {
    CloseOutlined,
    PaymentsOutlined,
    PeopleAltOutlined,
    RemoveCircleOutline,
    AccountBalanceWalletOutlined,
    CheckCircleOutline,
    PictureAsPdfOutlined,
    RefreshOutlined,
    SearchOutlined,
    VisibilityOutlined,
} from "@mui/icons-material";

import {
    useCallback,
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
    Employee,
    EmployeeService,
} from "../../services/EmployeeService";
import { useAuth } from "../../auth/AuthContext";


type PayrollRegisterRow = {

    employee:
        Employee;

    preview:
        any;

    snapshot:
        any;

    history:
        any[];

    error:
        string;
};


const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];


const fieldSx = {

    "& .MuiOutlinedInput-root": {

        borderRadius:
            2,

        color:
            "#E2E8F0",

        background:
            "rgba(15,23,42,0.55)",

        "& fieldset": {

            borderColor:
                "rgba(148,163,184,0.18)",

        },

        "&:hover fieldset": {

            borderColor:
                "rgba(56,189,248,0.34)",

        },

        "&.Mui-focused fieldset": {

            borderColor:
                "#38BDF8",

        },

    },

    "& .MuiInputLabel-root": {

        color:
            "#8492A6",

    },

    "& .MuiInputLabel-root.Mui-focused": {

        color:
            "#38BDF8",

    },

};


function money(
    value:
        unknown
): number {

    const n =
        Number(
            value
            ??
            0
        );

    if (
        !Number.isFinite(
            n
        )
    ) {

        return 0;

    }

    return (
        Math.round(
            n
            *
            100
        )
        /
        100
    );

}


function formatMoney(
    value:
        unknown
): string {

    return money(
        value
    ).toLocaleString(
        "en-US",
        {
            minimumFractionDigits:
                0,

            maximumFractionDigits:
                2,
        }
    );

}


function rowValues(
    row:
        PayrollRegisterRow
) {

    if (
        row.snapshot
    ) {

        return {

            basic:
                money(
                    row.snapshot.basic_salary
                ),

            overtime:
                money(
                    row.snapshot.overtime_amount
                ),

            overtimeHours:
                money(
                    row.snapshot.overtime_hours
                ),

            normalOt:
                money(
                    row.snapshot.normal_overtime_hours
                ),

            holidayOt:
                money(
                    row.snapshot.holiday_overtime_hours
                ),

            breakfast:
                money(
                    row.snapshot.breakfast_allowance_amount
                ),

            namaz:
                money(
                    row.snapshot.namaz_bonus_amount
                ),

            gross:
                money(
                    row.snapshot.gross_salary
                ),

            deduction:
                money(
                    row.snapshot.deduction
                ),

            net:
                money(
                    row.snapshot.net_salary
                ),

            paidLeave:
                Number(
                    row.snapshot.paid_leave_days
                    ??
                    0
                ),

            unpaidLeave:
                Number(
                    row.snapshot.unpaid_leave_days
                    ??
                    0
                ),

            absent:
                Number(
                    row.snapshot.absent_days
                    ??
                    0
                ),

            requiredHours:
                money(row.snapshot.required_basic_hours),

            actualHours:
                money(row.snapshot.actual_normal_hours),

            rawShortage:
                money(row.snapshot.raw_basic_hours_shortage),

            otUsedForShortage:
                money(row.snapshot.ot_hours_used_for_shortage),

            missingHours:
                money(row.snapshot.basic_hours_shortage),

            unpaidDeduction:
                money(
                    row.snapshot.unpaid_leave_deduction
                ),

            absentDeduction:
                money(
                    row.snapshot.absent_deduction
                ),

            automaticDeduction:
                money(
                    row.snapshot.automatic_deduction
                ),

            manualDeduction:
                money(
                    row.snapshot.manual_deduction
                ),
        };

    }


    const preview =
        row.preview;


    const automaticDeduction =
        money(
            preview
                ?.deductions
                ?.automatic_deduction
        );


    const gross =
        money(
            preview
                ?.earnings
                ?.gross_salary
        );


    return {

        basic:
            money(
                preview
                    ?.earnings
                    ?.basic_salary
            ),

        overtime:
            money(
                preview
                    ?.earnings
                    ?.overtime_amount
            ),

        overtimeHours:
            money(
                preview
                    ?.attendance
                    ?.overtime_hours
            ),

        normalOt:
            money(
                preview
                    ?.attendance
                    ?.normal_overtime_hours
            ),

        holidayOt:
            money(
                preview
                    ?.attendance
                    ?.holiday_overtime_hours
            ),

        breakfast:
            money(
                preview
                    ?.earnings
                    ?.breakfast_allowance_amount
            ),

        namaz:
            money(
                preview
                    ?.earnings
                    ?.namaz_bonus_amount
            ),

        gross,

        deduction:
            automaticDeduction,

        net:
            money(
                gross
                -
                automaticDeduction
            ),

        paidLeave:
            Number(
                preview
                    ?.attendance
                    ?.paid_leave_days
                ??
                preview
                    ?.deductions
                    ?.paid_leave_days
                ??
                0
            ),

        unpaidLeave:
            Number(
                preview
                    ?.attendance
                    ?.unpaid_leave_days
                ??
                preview
                    ?.deductions
                    ?.unpaid_leave_days
                ??
                0
            ),

        absent:
            Number(
                preview
                    ?.attendance
                    ?.absent_days
                ??
                preview
                    ?.deductions
                    ?.absent_days
                ??
                0
            ),

        requiredHours:
            money(preview?.attendance?.required_basic_hours),

        actualHours:
            money(preview?.attendance?.actual_normal_hours),

        rawShortage:
            money(preview?.attendance?.raw_basic_hours_shortage),

        otUsedForShortage:
            money(preview?.attendance?.ot_hours_used_for_shortage),

        missingHours:
            money(preview?.attendance?.basic_hours_shortage),

        unpaidDeduction:
            money(
                preview
                    ?.deductions
                    ?.unpaid_leave_deduction
            ),

        absentDeduction:
            money(
                preview
                    ?.deductions
                    ?.absent_deduction
            ),

        automaticDeduction,

        manualDeduction:
            0,
    };

}


export default function PayrollPage() {

    const {
        user,
    } =
        useAuth();


    const isSuperAdmin =
        Number(
            user?.role_id
        ) ===
            1;



    const now =
        new Date();


    const [
        year,
        setYear,
    ] =
        useState(
            now.getFullYear()
        );


    const [
        month,
        setMonth,
    ] =
        useState(
            now.getMonth()
            +
            1
        );


    const [
        rows,
        setRows,
    ] =
        useState<
            PayrollRegisterRow[]
        >(
            []
        );


    const [
        loading,
        setLoading,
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
        search,
        setSearch,
    ] =
        useState(
            ""
        );

    const [
        statusFilter,
        setStatusFilter,
    ] =
        useState<
            "all"
            |
            "live"
            |
            "finalized"
        >(
            "all"
        );


    const [
        selectedEmployeeIds,
        setSelectedEmployeeIds,
    ] =
        useState<number[]>(
            []
        );



    /* SPECTRA PAYROLL PHASE 3B BULK FINALIZE UI V1 */

    const [
        bulkFinalizeOpen,
        setBulkFinalizeOpen,
    ] =
        useState(
            false
        );


    const [
        bulkFinalizeBusy,
        setBulkFinalizeBusy,
    ] =
        useState(
            false
        );


    const [
        bulkFinalizeNote,
        setBulkFinalizeNote,
    ] =
        useState(
            ""
        );


    const [
        bulkFinalizeError,
        setBulkFinalizeError,
    ] =
        useState(
            ""
        );


    const [
        bulkFinalizeResult,
        setBulkFinalizeResult,
    ] =
        useState<any>(
            null
        );

    const [
        selectedRow,
        setSelectedRow,
    ] =
        useState<
            PayrollRegisterRow
            |
            null
        >(
            null
        );

    /* SPECTRA PAYROLL PHASE 3C-B1 PAYSLIP STATE V1 */
    const [payslipSavingSnapshotId, setPayslipSavingSnapshotId] = useState<number | null>(null);
    /* SPECTRA PAYROLL PAYSLIP THEMED SUCCESS DIALOG V1 */
    const [
        payslipSavedDialog,
        setPayslipSavedDialog,
    ] = useState<{
        open: boolean;
        path: string;
    }>({
        open: false,
        path: "",
    });


    const [
        finalizeRow,
        setFinalizeRow,
    ] =
        useState<
            PayrollRegisterRow
            |
            null
        >(
            null
        );


    const [
        finalizeManualDeduction,
        setFinalizeManualDeduction,
    ] =
        useState(
            "0"
        );


    const [
        finalizeNote,
        setFinalizeNote,
    ] =
        useState(
            ""
        );


    const [
        finalizeBusy,
        setFinalizeBusy,
    ] =
        useState(
            false
        );


    const [
        finalizeError,
        setFinalizeError,
    ] =
        useState(
            ""
        );



    const years =
        useMemo(
            () => {

                const result:
                    number[] =
                    [];

                for (
                    let value =
                        now.getFullYear()
                        -
                        3;
                    value <=
                        now.getFullYear()
                        +
                        2;
                    value +=
                        1
                ) {

                    result.push(
                        value
                    );

                }

                return result;

            },
            []
        );


    const loadRegister =
        useCallback(
            async () => {

                setLoading(
                    true
                );

                setError(
                    ""
                );


                try {

                    const employees =
                        await EmployeeService.list();


                    const source =
                        Array.isArray(
                            employees
                        )
                            ? employees
                            : [];


                    const result =
                        await Promise.all(
                            source.map(
                                async (
                                    employee
                                ): Promise<PayrollRegisterRow> => {

                                    try {

                                        const [
                                            preview,
                                            history,
                                        ] =
                                            await Promise.all([
                                                EmployeeService.payrollPreview({
                                                    employee_id:
                                                        employee.id,

                                                    year,

                                                    month,
                                                }),

                                                EmployeeService.payrollHistory(
                                                    employee.id
                                                ),
                                            ]);


                                        const snapshot =
                                            (
                                                Array.isArray(
                                                    history
                                                )
                                                    ? history
                                                    : []
                                            ).find(
                                                (
                                                    item:
                                                        any
                                                ) =>
                                                    Number(
                                                        item.payroll_year
                                                    ) ===
                                                        year
                                                    &&
                                                    Number(
                                                        item.payroll_month
                                                    ) ===
                                                        month
                                            )
                                            ??
                                            null;


                                        return {

                                            employee,

                                            preview,

                                            snapshot,

                                            history:
                                                Array.isArray(
                                                    history
                                                )
                                                    ? history
                                                    : [],

                                            error:
                                                "",
                                        };

                                    }
                                    catch (
                                        rowError
                                    ) {

                                        return {

                                            employee,

                                            preview:
                                                null,

                                            snapshot:
                                                null,

                                            history:
                                                [],

                                            error:
                                                rowError
                                                    instanceof Error
                                                    ? rowError.message
                                                    : "Payroll preview failed.",
                                        };

                                    }

                                }
                            )
                        );


                    setRows(
                        result
                    );

                }
                catch (
                    loadError
                ) {

                    setRows(
                        []
                    );

                    setError(
                        loadError
                            instanceof Error
                            ? loadError.message
                            : "Unable to load payroll register."
                    );

                }
                finally {

                    setLoading(
                        false
                    );

                }

            },
            [
                month,
                year,
            ]
        );


    useEffect(
        () => {

            void loadRegister();

        },
        [
            loadRegister,
        ]
    );


    const filteredRows =
        useMemo(
            () => {

                const needle =
                    search
                        .trim()
                        .toLowerCase();


                return rows.filter(
                    (
                        row
                    ) => {

                        if (
                            statusFilter ===
                                "live"
                            &&
                            (
                                Boolean(
                                    row.snapshot
                                )
                                ||
                                Boolean(
                                    row.error
                                )
                            )
                        ) {

                            return false;

                        }


                        if (
                            statusFilter ===
                                "finalized"
                            &&
                            !row.snapshot
                        ) {

                            return false;

                        }


                        if (
                            !needle
                        ) {

                            return true;

                        }


                        const employee =
                            row.employee;


                        return [
                            employee.employee_code,
                            employee.full_name,
                            employee.department,
                            employee.designation,
                            employee.mobile,
                        ]
                            .filter(
                                Boolean
                            )
                            .some(
                                (
                                    value
                                ) =>
                                    String(
                                        value
                                    )
                                        .toLowerCase()
                                        .includes(
                                            needle
                                        )
                            );

                    }
                );

            },
            [
                rows,
                search,
                statusFilter,
            ]
        );

    const selectableFilteredRows =
        useMemo(
            () =>
                filteredRows.filter(
                    (
                        row
                    ) =>
                        !row.snapshot
                        &&
                        !row.error
                ),
            [
                filteredRows,
            ]
        );


    const selectedFilteredCount =
        selectableFilteredRows.filter(
            (
                row
            ) =>
                selectedEmployeeIds.includes(
                    row.employee.id
                )
        ).length;


    const allFilteredSelected =
        selectableFilteredRows.length >
            0
        &&
        selectedFilteredCount ===
            selectableFilteredRows.length;


    const someFilteredSelected =
        selectedFilteredCount >
            0
        &&
        !allFilteredSelected;


    const toggleRowSelection =
        (
            employeeId:
                number
        ) => {

            setSelectedEmployeeIds(
                (
                    current
                ) =>
                    current.includes(
                        employeeId
                    )
                        ? current.filter(
                            (
                                id
                            ) =>
                                id !==
                                employeeId
                        )
                        : [
                            ...current,
                            employeeId,
                        ]
            );

        };


    const toggleSelectAllFiltered =
        () => {

            const filteredIds =
                selectableFilteredRows.map(
                    (
                        row
                    ) =>
                        row.employee.id
                );


            if (
                allFilteredSelected
            ) {

                setSelectedEmployeeIds(
                    (
                        current
                    ) =>
                        current.filter(
                            (
                                id
                            ) =>
                                !filteredIds.includes(
                                    id
                                )
                        )
                );

                return;

            }


            setSelectedEmployeeIds(
                (
                    current
                ) =>
                    Array.from(
                        new Set([
                            ...current,
                            ...filteredIds,
                        ])
                    )
            );

        };


    useEffect(
        () => {

            setSelectedEmployeeIds(
                []
            );

        },
        [
            month,
            year,
        ]
    );


    useEffect(
        () => {

            setSelectedEmployeeIds(
                (
                    current
                ) =>
                    current.filter(
                        (
                            employeeId
                        ) =>
                            rows.some(
                                (
                                    row
                                ) =>
                                    row.employee.id ===
                                        employeeId
                                    &&
                                    !row.snapshot
                                    &&
                                    !row.error
                            )
                    )
            );

        },
        [
            rows,
        ]
    );

    const totals =
        useMemo(
            () => {

                return rows.reduce(
                    (
                        acc,
                        row
                    ) => {

                        if (
                            row.error
                        ) {

                            acc.errors +=
                                1;

                            return acc;

                        }


                        const values =
                            rowValues(
                                row
                            );


                        acc.gross +=
                            values.gross;

                        acc.deduction +=
                            values.deduction;

                        acc.net +=
                            values.net;

                        acc.ot +=
                            values.overtime;

                        acc.finalized +=
                            row.snapshot
                                ? 1
                                : 0;

                        return acc;

                    },
                    {
                        gross:
                            0,

                        deduction:
                            0,

                        net:
                            0,

                        ot:
                            0,

                        finalized:
                            0,

                        errors:
                            0,
                    }
                );

            },
            [
                rows,
            ]
        );


    const bulkSelectedRows =
        useMemo(
            () =>
                rows.filter(
                    (
                        row
                    ) =>
                        selectedEmployeeIds.includes(
                            row.employee.id
                        )
                        &&
                        !row.snapshot
                        &&
                        !row.error
                ),
            [
                rows,
                selectedEmployeeIds,
            ]
        );


    const bulkSelectedTotals =
        useMemo(
            () =>
                bulkSelectedRows.reduce(
                    (
                        acc,
                        row
                    ) => {

                        const values =
                            rowValues(
                                row
                            );


                        acc.gross +=
                            values.gross;

                        acc.deduction +=
                            values.automaticDeduction;

                        acc.net +=
                            values.net;


                        return acc;

                    },
                    {
                        gross:
                            0,

                        deduction:
                            0,

                        net:
                            0,
                    }
                ),
            [
                bulkSelectedRows,
            ]
        );

    /* SPECTRA PAYROLL PHASE 3C-B1 PAYSLIP HANDLER V1 */
    async function savePayslip(row: PayrollRegisterRow) {
        if (!row.snapshot) {
            window.alert("Only finalized payroll can generate a payslip.");
            return;
        }

        const employeeId = Number(row.employee.id);
        const snapshotId = Number(row.snapshot.id);

        if (!Number.isInteger(employeeId) || employeeId <= 0) {
            window.alert("Invalid employee.");
            return;
        }

        if (!Number.isInteger(snapshotId) || snapshotId <= 0) {
            window.alert("Invalid finalized payroll snapshot.");
            return;
        }

        setPayslipSavingSnapshotId(snapshotId);

        try {
            const result = await EmployeeService.savePayrollPayslip({
                employee_id: employeeId,
                snapshot_id: snapshotId
            });

            const savedPath = String(result?.path ?? "").trim();

            /* Payslip success is displayed inside the PDF preview window. */

            /* PDF preview now owns the Payslip success notification. */
        }
        catch (cause) {
            console.error(cause);

            window.alert(
                cause instanceof Error
                    ? cause.message
                    : "Payslip could not be saved."
            );
        }
        finally {
            setPayslipSavingSnapshotId(null);
        }
    }

    const selectedValues =
        selectedRow
            ? rowValues(
                selectedRow
            )
            : null;


    const finalizeValues =
        finalizeRow
            ? rowValues(
                finalizeRow
            )
            : null;


    const finalizeManualValue =
        money(
            finalizeManualDeduction
        );


    const finalizeAutomaticValue =
        finalizeValues
            ? finalizeValues.automaticDeduction
            : 0;


    const finalizeTotalValue =
        money(
            finalizeAutomaticValue
            +
            finalizeManualValue
        );


    const finalizeNetValue =
        money(
            (
                finalizeValues
                    ?.gross
                ??
                0
            )
            -
            finalizeTotalValue
        );


    const openFinalize =
        (
            row:
                PayrollRegisterRow
        ) => {

            if (
                !isSuperAdmin
                ||
                row.snapshot
                ||
                row.error
            ) {

                return;

            }


            setFinalizeRow(
                row
            );

            setFinalizeManualDeduction(
                "0"
            );

            setFinalizeNote(
                ""
            );

            setFinalizeError(
                ""
            );

        };


    const closeFinalize =
        () => {

            if (
                finalizeBusy
            ) {

                return;

            }

            setFinalizeRow(
                null
            );

            setFinalizeManualDeduction(
                "0"
            );

            setFinalizeNote(
                ""
            );

            setFinalizeError(
                ""
            );

        };


    const openBulkFinalize =
        () => {

            if (
                !isSuperAdmin
            ) {

                setBulkFinalizeError(
                    "Super Admin access is required to bulk finalize payroll."
                );

                return;

            }


            if (
                bulkSelectedRows.length ===
                    0
            ) {

                return;

            }


            setBulkFinalizeNote(
                ""
            );

            setBulkFinalizeError(
                ""
            );

            setBulkFinalizeResult(
                null
            );

            setBulkFinalizeOpen(
                true
            );

        };


    const closeBulkFinalize =
        () => {

            if (
                bulkFinalizeBusy
            ) {

                return;

            }


            setBulkFinalizeOpen(
                false
            );

            setBulkFinalizeError(
                ""
            );

            setBulkFinalizeResult(
                null
            );

        };


    const confirmBulkFinalize =
        async () => {

            if (
                !isSuperAdmin
            ) {

                setBulkFinalizeError(
                    "Super Admin access is required to bulk finalize payroll."
                );

                return;

            }


            const employeeIds =
                bulkSelectedRows.map(
                    (
                        row
                    ) =>
                        row.employee.id
                );


            if (
                employeeIds.length ===
                    0
            ) {

                setBulkFinalizeError(
                    "No eligible Live Preview payroll rows are selected."
                );

                return;

            }


            setBulkFinalizeBusy(
                true
            );

            setBulkFinalizeError(
                ""
            );


            try {

                const result =
                    await EmployeeService.payrollBulkFinalize({
                        employee_ids:
                            employeeIds,

                        year,

                        month,

                        note:
                            bulkFinalizeNote.trim()
                            ||
                            null,
                    });


                setBulkFinalizeResult(
                    result
                );


                const failedIds =
                    Array.isArray(
                        result?.results
                    )
                        ? result.results
                            .filter(
                                (
                                    item:
                                        any
                                ) =>
                                    !item.ok
                            )
                            .map(
                                (
                                    item:
                                        any
                                ) =>
                                    Number(
                                        item.employee_id
                                    )
                            )
                            .filter(
                                (
                                    employeeId:
                                        number
                                ) =>
                                    Number.isInteger(
                                        employeeId
                                    )
                                    &&
                                    employeeId >
                                        0
                            )
                        : [];


                await loadRegister();


                setSelectedEmployeeIds(
                    failedIds
                );

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setBulkFinalizeError(
                    cause instanceof Error
                        ? cause.message
                        : "Bulk payroll could not be finalized."
                );

            }
            finally {

                setBulkFinalizeBusy(
                    false
                );

            }

        };

    const confirmFinalize =
        async () => {

            if (
                !finalizeRow
                ||
                finalizeRow.snapshot
            ) {

                return;

            }


            if (
                !isSuperAdmin
            ) {

                setFinalizeError(
                    "Super Admin access is required to finalize payroll."
                );

                return;

            }


            const manualRaw =
                Number(
                    finalizeManualDeduction
                    ||
                    0
                );


            if (
                !Number.isFinite(
                    manualRaw
                )
                ||
                manualRaw <
                    0
            ) {

                setFinalizeError(
                    "Enter a valid non-negative Manual Deduction."
                );

                return;

            }


            const values =
                rowValues(
                    finalizeRow
                );


            const total =
                money(
                    values.automaticDeduction
                    +
                    manualRaw
                );


            if (
                total >
                    values.gross
            ) {

                setFinalizeError(
                    "Total deduction cannot exceed Gross Salary."
                );

                return;

            }


            setFinalizeBusy(
                true
            );

            setFinalizeError(
                ""
            );


            try {

                await EmployeeService.payrollFinalize({
                    employee_id:
                        finalizeRow.employee.id,

                    year,

                    month,

                    deduction:
                        manualRaw,

                    note:
                        finalizeNote.trim()
                        ||
                        null,

                    created_by:
                        user?.id
                        ??
                        null,
                });


                await loadRegister();


                setFinalizeRow(
                    null
                );

                setFinalizeManualDeduction(
                    "0"
                );

                setFinalizeNote(
                    ""
                );

                setSelectedRow(
                    null
                );

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setFinalizeError(
                    cause instanceof Error
                        ? cause.message
                        : "Payroll could not be finalized."
                );

            }
            finally {

                setFinalizeBusy(
                    false
                );

            }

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

            <Box
                sx={{
                    px: {
                        xs:
                            2,

                        md:
                            3,
                    },

                    py:
                        2.5,

                    minHeight:
                        "100%",
                }}
            >

                <Box
                    sx={{
                        display:
                            "flex",

                        justifyContent:
                            "space-between",

                        alignItems: {
                            xs:
                                "stretch",

                            md:
                                "flex-end",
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
                            2.2,
                    }}
                >

                    <Box>

                        <Typography
                            sx={{
                                color:
                                    "#F97316",

                                fontSize:
                                    11,

                                fontWeight:
                                    850,

                                letterSpacing:
                                    1.2,
                            }}
                        >
                            PAYROLL MANAGEMENT
                        </Typography>


                        <Typography
                            sx={{
                                color:
                                    "#F8FAFC",

                                fontSize: {
                                    xs:
                                        24,

                                    md:
                                        28,
                                },

                                fontWeight:
                                    900,

                                mt:
                                    0.35,
                            }}
                        >
                            Monthly Payroll Register
                        </Typography>


                        <Typography
                            sx={{
                                color:
                                    "#8492A6",

                                fontSize:
                                    12,

                                mt:
                                    0.3,
                            }}
                        >
                            Attendance V2 payroll, leave deductions and finalized salary snapshots.
                        </Typography>

                    </Box>


                    <Box
                        sx={{
                            display:
                                "flex",

                            gap:
                                1,

                            alignItems:
                                "center",

                            flexWrap:
                                "wrap",
                        }}
                    >

                        <TextField
                            select
                            size="small"
                            label="Month"
                            value={
                                month
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setMonth(
                                        Number(
                                            event.target.value
                                        )
                                    )
                            }
                            sx={{
                                ...fieldSx,

                                width:
                                    150,
                            }}
                        >

                            {
                                monthNames.map(
                                    (
                                        name,
                                        index
                                    ) => (

                                        <MenuItem
                                            key={
                                                name
                                            }
                                            value={
                                                index
                                                +
                                                1
                                            }
                                        >
                                            {name}
                                        </MenuItem>

                                    )
                                )
                            }

                        </TextField>


                        <TextField
                            select
                            size="small"
                            label="Year"
                            value={
                                year
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setYear(
                                        Number(
                                            event.target.value
                                        )
                                    )
                            }
                            sx={{
                                ...fieldSx,

                                width:
                                    120,
                            }}
                        >

                            {
                                years.map(
                                    (
                                        value
                                    ) => (

                                        <MenuItem
                                            key={
                                                value
                                            }
                                            value={
                                                value
                                            }
                                        >
                                            {value}
                                        </MenuItem>

                                    )
                                )
                            }

                        </TextField>


                        <Button
                            variant="outlined"
                            startIcon={
                                loading
                                    ? (
                                        <CircularProgress
                                            size={15}
                                        />
                                    )
                                    : (
                                        <RefreshOutlined />
                                    )
                            }
                            onClick={
                                () =>
                                    void loadRegister()
                            }
                            disabled={
                                loading
                            }
                            sx={{
                                height:
                                    40,

                                borderRadius:
                                    2,

                                borderColor:
                                    "rgba(56,189,248,0.55)",

                                color:
                                    "#38BDF8",

                                textTransform:
                                    "none",

                                fontWeight:
                                    800,
                            }}
                        >
                            Refresh
                        </Button>

                    </Box>

                </Box>


                {
                    error
                        ? (

                            <Paper
                                elevation={0}
                                sx={{
                                    p:
                                        1.3,

                                    mb:
                                        1.6,

                                    borderRadius:
                                        2,

                                    border:
                                        "1px solid rgba(248,113,113,0.30)",

                                    background:
                                        "rgba(248,113,113,0.06)",

                                    color:
                                        "#FCA5A5",

                                    fontSize:
                                        12,
                                }}
                            >
                                {error}
                            </Paper>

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
                                "repeat(2, minmax(0,1fr))",

                            xl:
                                "repeat(5, minmax(0,1fr))",
                        },

                        gap:
                            1.2,

                        mb:
                            2,
                    }}
                >

                    {
                        [
                            [
                                "Employees",
                                rows.length,
                                "#A78BFA",
                            ],

                            [
                                "Gross Payroll",
                                `৳ ${formatMoney(totals.gross)}`,
                                "#38BDF8",
                            ],

                            [
                                "Total Deduction",
                                `৳ ${formatMoney(totals.deduction)}`,
                                "#F87171",
                            ],

                            [
                                "Net Payroll",
                                `৳ ${formatMoney(totals.net)}`,
                                "#34D399",
                            ],

                            [
                                "Finalized",
                                `${totals.finalized} / ${rows.length}`,
                                "#F97316",
                            ],
                        ].map(
                            (
                                [
                                    label,
                                    value,
                                    color,
                                ]
                            ) => (

                                <Paper
                                    key={label}
                                    elevation={0}
                                    className={
                                        `spectra-payment-kpi spectra-payroll-true-kpi ${
                                            label === "Employees"
                                                ? "spectra-payroll-kpi-employees"
                                                : label === "Gross Payroll"
                                                    ? "spectra-payroll-kpi-gross"
                                                    : label === "Total Deduction"
                                                        ? "spectra-payroll-kpi-deduction"
                                                        : label === "Net Payroll"
                                                            ? "spectra-payroll-kpi-net"
                                                            : "spectra-payroll-kpi-finalized"
                                        }`
                                    }
                                >

                                    <Box className="spectra-payment-kpi-icon">

                                        {
                                            label === "Employees"
                                                ? <PeopleAltOutlined />
                                                : label === "Total Deduction"
                                                    ? <RemoveCircleOutline />
                                                    : label === "Net Payroll"
                                                        ? <AccountBalanceWalletOutlined />
                                                        : label === "Finalized"
                                                            ? <CheckCircleOutline />
                                                            : <PaymentsOutlined />
                                        }

                                    </Box>

                                    <Box className="spectra-payment-kpi-copy">

                                        <Typography>
                                            {label}
                                        </Typography>

                                        <strong>
                                            {value}
                                        </strong>

                                    </Box>

                                </Paper>

                            )
                        )
                    }

                </Box>


                <Paper
                    elevation={0}
                    sx={{
                        overflow:
                            "hidden",

                        borderRadius:
                            "28px",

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
                                1.3,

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
                                Employee Payroll Register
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
                                    `${monthNames[month - 1]} ${year} • ${filteredRows.length} employees`
                                }
                            </Typography>

                        </Box>


                                                {/* SPECTRA PAYROLL PHASE 3A REGISTER CONTROLS V1 */}
                        {/* SPECTRA PAYROLL PHASE 3A CONTROLS CLEAN REBUILD V2 */}

                        <Box
                            sx={{
                                display:
                                    "flex",

                                alignItems:
                                    "center",

                                justifyContent:
                                    "flex-end",

                                gap:
                                    0.8,

                                flexWrap: {
                                    xs:
                                        "wrap",

                                    xl:
                                        "nowrap",
                                },

                                width: {
                                    xs:
                                        "100%",

                                    lg:
                                        "auto",
                                },

                                ml: {
                                    xs:
                                        0,

                                    lg:
                                        "auto",
                                },
                            }}
                        >

                            <TextField
                                select
                                size="small"
                                label="Status"
                                value={
                                    statusFilter
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setStatusFilter(
                                            event.target.value as "all" | "live" | "finalized"
                                        )
                                }
                                sx={{
                                    ...fieldSx,

                                    width:
                                        135,

                                    flexShrink:
                                        0,
                                }}
                            >

                                <MenuItem value="all">
                                    All
                                </MenuItem>

                                <MenuItem value="live">
                                    Live Preview
                                </MenuItem>

                                <MenuItem value="finalized">
                                    Finalized
                                </MenuItem>

                            </TextField>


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
                                                    color:
                                                        "#718096",

                                                    fontSize:
                                                        18,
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

                                        sm:
                                            220,

                                        xl:
                                            235,
                                    },

                                    flexShrink:
                                        0,
                                }}
                            />


                            <Button
                                variant="outlined"
                                startIcon={
                                    <PaymentsOutlined
                                        fontSize="small"
                                    />
                                }
                                disabled={
                                    !isSuperAdmin
                                    ||
                                    selectedEmployeeIds.length ===
                                        0
                                }
                                onClick={
                                    openBulkFinalize
                                }
                                sx={{
                                    height:
                                        38,

                                    px:
                                        1.1,

                                    flexShrink:
                                        0,

                                    color:
                                        "#34D399",

                                    borderColor:
                                        "rgba(52,211,153,0.38)",

                                    textTransform:
                                        "none",

                                    fontWeight:
                                        850,

                                    "&:hover": {
                                        borderColor:
                                            "rgba(52,211,153,0.64)",

                                        background:
                                            "rgba(52,211,153,0.07)",
                                    },

                                    "&.Mui-disabled": {
                                        color:
                                            "#475569",

                                        borderColor:
                                            "rgba(71,85,105,0.30)",
                                    },
                                }}
                            >
                                Bulk Finalize
                            </Button>

                            <Chip
                                size="small"
                                label={
                                    `${selectedEmployeeIds.length} selected`
                                }
                                sx={{
                                    height:
                                        38,

                                    px:
                                        0.6,

                                    flexShrink:
                                        0,

                                    color:
                                        selectedEmployeeIds.length > 0
                                            ? "#34D399"
                                            : "#718096",

                                    background:
                                        selectedEmployeeIds.length > 0
                                            ? "rgba(52,211,153,0.08)"
                                            : "rgba(71,85,105,0.08)",

                                    border:
                                        selectedEmployeeIds.length > 0
                                            ? "1px solid rgba(52,211,153,0.28)"
                                            : "1px solid rgba(71,85,105,0.22)",

                                    fontWeight:
                                        800,
                                }}
                            />


                            <Button
                                variant="text"
                                disabled={
                                    selectedEmployeeIds.length === 0
                                }
                                onClick={
                                    () =>
                                        setSelectedEmployeeIds(
                                            []
                                        )
                                }
                                sx={{
                                    height:
                                        38,

                                    minWidth:
                                        56,

                                    px:
                                        0.8,

                                    flexShrink:
                                        0,

                                    color:
                                        "#94A3B8",

                                    textTransform:
                                        "none",

                                    fontWeight:
                                        750,
                                }}
                            >
                                Clear
                            </Button>

                        </Box>

                    </Box>


                    <TableContainer
                        sx={{
                            overflowX:
                                "auto",
                        }}
                    >

                        <Table
                            size="small"
                            sx={{
                                minWidth:
                                    1560,

                                borderCollapse:
                                    "separate",

                                borderSpacing:
                                    0,
                            }}
                        >

                            <TableHead>

                                <TableRow>

                                    {/* SPECTRA PAYROLL PHASE 3A TABLE SELECTION V1 */}

                                    <TableCell
                                        align="center"
                                        sx={{
                                            width:
                                                46,

                                            minWidth:
                                                46,

                                            p:
                                                0.5,

                                            borderColor:
                                                "rgba(148,163,184,0.12)",

                                            background:
                                                "rgba(30,41,59,0.52)",
                                        }}
                                    >

                                        <Tooltip
                                            title="Select all filtered live payroll rows"
                                        >

                                            <span>

                                                <Checkbox
                                                    size="small"
                                                    checked={
                                                        allFilteredSelected
                                                    }
                                                    indeterminate={
                                                        someFilteredSelected
                                                    }
                                                    disabled={
                                                        selectableFilteredRows.length === 0
                                                    }
                                                    onChange={
                                                        toggleSelectAllFiltered
                                                    }
                                                    sx={{
                                                        color:
                                                            "#64748B",

                                                        "&.Mui-checked": {
                                                            color:
                                                                "#34D399",
                                                        },

                                                        "&.MuiCheckbox-indeterminate": {
                                                            color:
                                                                "#34D399",
                                                        },
                                                    }}
                                                />

                                            </span>

                                        </Tooltip>

                                    </TableCell>

                                    {
                                        [
                                            "Employee",
                                            "Department",
                                            "Basic",
                                            "OT",
                                            "Breakfast",
                                            "Namaz",
                                            "Gross",
                                            "Deduction",
                                            "Net",
                                            "Leave & Absence",
                                            "Missing Hours",
                                            "Status",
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
                                                            "Basic",
                                                            "OT",
                                                            "Breakfast",
                                                            "Namaz",
                                                            "Gross",
                                                            "Deduction",
                                                            "Net",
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

                                                        whiteSpace:
                                                            "nowrap",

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
                                    &&
                                    rows.length ===
                                        0
                                        ? (

                                            <TableRow>

                                                <TableCell
                                                    colSpan={14}
                                                    align="center"
                                                    sx={{
                                                        py:
                                                            6,

                                                        borderBottom:
                                                            "none",

                                                        color:
                                                            "#94A3B8",
                                                    }}
                                                >

                                                    <CircularProgress
                                                        size={26}
                                                    />

                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                1,

                                                            fontSize:
                                                                11.5,
                                                        }}
                                                    >
                                                        Loading payroll register...
                                                    </Typography>

                                                </TableCell>

                                            </TableRow>

                                        )
                                        : filteredRows.length ===
                                            0
                                            ? (

                                                <TableRow>

                                                    <TableCell
                                                        colSpan={14}
                                                        align="center"
                                                        sx={{
                                                            py:
                                                                6,

                                                            borderBottom:
                                                                "none",

                                                            color:
                                                                "#718096",

                                                            fontSize:
                                                                12,
                                                        }}
                                                    >
                                                        No payroll employees found.
                                                    </TableCell>

                                                </TableRow>

                                            )
                                            : filteredRows.map(
                                                (
                                                    row
                                                ) => {

                                                    const values =
                                                        rowValues(
                                                            row
                                                        );


                                                    return (

                                                        <TableRow
                                                            key={
                                                                row.employee.id
                                                            }
                                                            hover
                                                        >

                                                                                                                        {/* SPECTRA PAYROLL PHASE 3A ROW CHECKBOX V1 */}

                                                            <TableCell
                                                                align="center"
                                                                sx={{
                                                                    width:
                                                                        46,

                                                                    minWidth:
                                                                        46,

                                                                    p:
                                                                        0.5,

                                                                    borderColor:
                                                                        "rgba(148,163,184,0.09)",
                                                                }}
                                                            >

                                                                <Tooltip
                                                                    title={
                                                                        row.snapshot
                                                                            ? "Already finalized"
                                                                            : row.error
                                                                                ? "Payroll row has an error"
                                                                                : "Select for bulk payroll"
                                                                    }
                                                                >

                                                                    <span>

                                                                        <Checkbox
                                                                            size="small"
                                                                            checked={
                                                                                selectedEmployeeIds.includes(
                                                                                    row.employee.id
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                Boolean(
                                                                                    row.snapshot
                                                                                )
                                                                                ||
                                                                                Boolean(
                                                                                    row.error
                                                                                )
                                                                            }
                                                                            onChange={
                                                                                () =>
                                                                                    toggleRowSelection(
                                                                                        row.employee.id
                                                                                    )
                                                                            }
                                                                            sx={{
                                                                                color:
                                                                                    "#64748B",

                                                                                "&.Mui-checked": {
                                                                                    color:
                                                                                        "#34D399",
                                                                                },

                                                                                "&.Mui-disabled": {
                                                                                    color:
                                                                                        "#334155",
                                                                                },
                                                                            }}
                                                                        />

                                                                    </span>

                                                                </Tooltip>

                                                            </TableCell>

<TableCell
                                                                sx={{
                                                                    borderColor:
                                                                        "rgba(148,163,184,0.09)",
                                                                }}
                                                            >

                                                                <Typography
                                                                    sx={{
                                                                        color:
                                                                            "#F8FAFC",

                                                                        fontSize:
                                                                            11.5,

                                                                        fontWeight:
                                                                            800,
                                                                    }}
                                                                >
                                                                    {
                                                                        row.employee.full_name
                                                                    }
                                                                </Typography>


                                                                <Typography
                                                                    sx={{
                                                                        color:
                                                                            "#F97316",

                                                                        fontSize:
                                                                            9.5,

                                                                        fontWeight:
                                                                            750,
                                                                    }}
                                                                >
                                                                    {
                                                                        row.employee.employee_code
                                                                    }
                                                                </Typography>

                                                            </TableCell>


                                                            <TableCell
                                                                sx={{
                                                                    borderColor:
                                                                        "rgba(148,163,184,0.09)",
                                                                }}
                                                            >

                                                                <Typography
                                                                    sx={{
                                                                        color:
                                                                            "#CBD5E1",

                                                                        fontSize:
                                                                            10.5,

                                                                        fontWeight:
                                                                            700,
                                                                    }}
                                                                >
                                                                    {
                                                                        row.employee.department
                                                                        ||
                                                                        "—"
                                                                    }
                                                                </Typography>


                                                                <Typography
                                                                    sx={{
                                                                        color:
                                                                            "#718096",

                                                                        fontSize:
                                                                            9.5,
                                                                    }}
                                                                >
                                                                    {
                                                                        row.employee.designation
                                                                        ||
                                                                        "—"
                                                                    }
                                                                </Typography>

                                                            </TableCell>


                                                            {
                                                                row.error
                                                                    ? (

                                                                        <TableCell
                                                                            colSpan={9}
                                                                            sx={{
                                                                                color:
                                                                                    "#FCA5A5",

                                                                                fontSize:
                                                                                    10.5,

                                                                                borderColor:
                                                                                    "rgba(148,163,184,0.09)",
                                                                            }}
                                                                        >
                                                                            {row.error}
                                                                        </TableCell>

                                                                    )
                                                                    : (
                                                                        <>
                                                                            {
                                                                                [
                                                                                    values.basic,
                                                                                    values.overtime,
                                                                                    values.breakfast,
                                                                                    values.namaz,
                                                                                    values.gross,
                                                                                    values.deduction,
                                                                                    values.net,
                                                                                ].map(
                                                                                    (
                                                                                        amount,
                                                                                        index
                                                                                    ) => (

                                                                                        <TableCell
                                                                                            key={
                                                                                                index
                                                                                            }
                                                                                            align="right"
                                                                                            sx={{
                                                                                                color:
                                                                                                    index ===
                                                                                                        6
                                                                                                        ? "#34D399"
                                                                                                        : index ===
                                                                                                            5
                                                                                                            ? "#F87171"
                                                                                                            : "#CBD5E1",

                                                                                                fontSize:
                                                                                                    10.5,

                                                                                                fontWeight:
                                                                                                    index >=
                                                                                                        4
                                                                                                        ? 800
                                                                                                        : 650,

                                                                                                borderColor:
                                                                                                    "rgba(148,163,184,0.09)",

                                                                                                whiteSpace:
                                                                                                    "nowrap",
                                                                                            }}
                                                                                        >
                                                                                            {"৳"}{" "}
                                                                                            {
                                                                                                formatMoney(
                                                                                                    amount
                                                                                                )
                                                                                            }
                                                                                        </TableCell>

                                                                                    )
                                                                                )
                                                                            }


                                                                            <TableCell
                                                                                sx={{
                                                                                    borderColor:
                                                                                        "rgba(148,163,184,0.09)",

                                                                                    whiteSpace:
                                                                                        "nowrap",
                                                                                }}
                                                                            >
                                                                                                                                                                {/* SPECTRA_PAYROLL_LEAVE_BADGES_START */}
                                                                                <Box className="spectra-payroll-leave-badges">
                                                                                    <Tooltip title="Paid Leave: no salary deduction">
                                                                                        <Box component="span" className="spectra-payroll-leave-badge is-paid">
                                                                                            Paid {values.paidLeave}
                                                                                        </Box>
                                                                                    </Tooltip>

                                                                                    <Tooltip
                                                                                        title={`Unpaid Leave deduction: ৳ ${formatMoney(values.unpaidDeduction)}`}
                                                                                    >
                                                                                        <Box component="span" className="spectra-payroll-leave-badge is-unpaid">
                                                                                            Unpaid {values.unpaidLeave}
                                                                                        </Box>
                                                                                    </Tooltip>

                                                                                    <Tooltip
                                                                                        title={`Absent deduction: ৳ ${formatMoney(values.absentDeduction)}`}
                                                                                    >
                                                                                        <Box component="span" className="spectra-payroll-leave-badge is-absent">
                                                                                            Absent {values.absent}
                                                                                        </Box>
                                                                                    </Tooltip>
                                                                                </Box>
                                                                                {/* SPECTRA_PAYROLL_LEAVE_BADGES_END */}
                                                                            </TableCell>

                                                                            {/* SPECTRA_PAYROLL_MISSING_HOURS_AUDIT_V1 */}
                                                                            <TableCell
                                                                                sx={{
                                                                                    borderColor:
                                                                                        "rgba(148,163,184,0.09)",
                                                                                    whiteSpace:
                                                                                        "nowrap",
                                                                                }}
                                                                            >
                                                                                <Tooltip
                                                                                    title={`Required ${formatMoney(values.requiredHours)}h • Recorded ${formatMoney(values.actualHours)}h • OT adjusted ${formatMoney(values.otUsedForShortage)}h • No salary deduction for remaining shortage`}
                                                                                >
                                                                                    <Chip
                                                                                        size="small"
                                                                                        label={`${formatMoney(values.missingHours)} hr`}
                                                                                        sx={{
                                                                                            color:
                                                                                                values.missingHours > 0
                                                                                                    ? "#FBBF24"
                                                                                                    : "#34D399",
                                                                                            background:
                                                                                                values.missingHours > 0
                                                                                                    ? "rgba(251,191,36,0.09)"
                                                                                                    : "rgba(52,211,153,0.08)",
                                                                                            border:
                                                                                                values.missingHours > 0
                                                                                                    ? "1px solid rgba(251,191,36,0.28)"
                                                                                                    : "1px solid rgba(52,211,153,0.24)",
                                                                                            fontWeight:
                                                                                                800,
                                                                                        }}
                                                                                    />
                                                                                </Tooltip>
                                                                            </TableCell>
                                                                        </>
                                                                    )
                                                            }


                                                            <TableCell
                                                                sx={{
                                                                    borderColor:
                                                                        "rgba(148,163,184,0.09)",
                                                                }}
                                                            >

                                                                {
                                                                    row.error
                                                                        ? (
                                                                            <Chip
                                                                                size="small"
                                                                                label="Error"
                                                                                sx={{
                                                                                    color:
                                                                                        "#FCA5A5",

                                                                                    background:
                                                                                        "rgba(248,113,113,0.10)",

                                                                                    border:
                                                                                        "1px solid rgba(248,113,113,0.24)",
                                                                                }}
                                                                            />
                                                                        )
                                                                        : (
                                                                            <Chip
                                                                                size="small"
                                                                                label={
                                                                                    row.snapshot
                                                                                        ? "Finalized"
                                                                                        : "Live Preview"
                                                                                }
                                                                                sx={{
                                                                                    color:
                                                                                        row.snapshot
                                                                                            ? "#34D399"
                                                                                            : "#38BDF8",

                                                                                    background:
                                                                                        row.snapshot
                                                                                            ? "rgba(52,211,153,0.08)"
                                                                                            : "rgba(56,189,248,0.08)",

                                                                                    border:
                                                                                        row.snapshot
                                                                                            ? "1px solid rgba(52,211,153,0.24)"
                                                                                            : "1px solid rgba(56,189,248,0.24)",

                                                                                    fontWeight:
                                                                                        750,
                                                                                }}
                                                                            />
                                                                        )
                                                                }

                                                            </TableCell>


                                                            <TableCell
                                                                align="right"
                                                                sx={{
                                                                    borderColor:
                                                                        "rgba(148,163,184,0.09)",
                                                                }}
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
                                                                    }}
                                                                >

                                                                    {
                                                                        !row.snapshot
                                                                            ? (

                                                                                <Tooltip
                                                                                    title={
                                                                                        isSuperAdmin
                                                                                            ? "Finalize payroll"
                                                                                            : "Super Admin required"
                                                                                    }
                                                                                >

                                                                                    <span>

                                                                                        <IconButton
                                                                                            size="small"
                                                                                            disabled={
                                                                                                !isSuperAdmin
                                                                                                ||
                                                                                                Boolean(
                                                                                                    row.error
                                                                                                )
                                                                                            }
                                                                                            onClick={
                                                                                                () =>
                                                                                                    openFinalize(
                                                                                                        row
                                                                                                    )
                                                                                            }
                                                                                            sx={{
                                                                                                color:
                                                                                                    "#34D399",

                                                                                                border:
                                                                                                    "1px solid rgba(52,211,153,0.40)",

                                                                                                borderRadius:
                                                                                                    1.5,

                                                                                                "&:hover": {
                                                                                                    background:
                                                                                                        "rgba(52,211,153,0.09)",
                                                                                                },

                                                                                                "&.Mui-disabled": {
                                                                                                    color:
                                                                                                        "#475569",

                                                                                                    borderColor:
                                                                                                        "rgba(71,85,105,0.35)",
                                                                                                },
                                                                                            }}
                                                                                        >
                                                                                            <PaymentsOutlined
                                                                                                fontSize="small"
                                                                                            />
                                                                                        </IconButton>

                                                                                    </span>

                                                                                </Tooltip>

                                                                            )
                                                                            : null
                                                                    }

{/* SPECTRA PAYROLL PHASE 3C-B1 ROW PDF ACTION V1 */}
{
    row.snapshot
        ? (
            <Tooltip title="Payslip PDF">
                <span>
                    <IconButton
                        size="small"
                        disabled={
                            Boolean(row.error)
                            ||
                            payslipSavingSnapshotId === Number(row.snapshot.id)
                        }
                        onClick={
                            () => void savePayslip(row)
                        }
                        sx={{
                            color: "#EF4444",
                            border: "1px solid rgba(239,68,68,0.40)",
                            borderRadius: 1.5,
                            "&:hover": {
                                background: "rgba(239,68,68,0.09)",
                            },
                            "&.Mui-disabled": {
                                color: "#475569",
                                borderColor: "rgba(71,85,105,0.35)",
                            },
                        }}
                    >
                        {
                            payslipSavingSnapshotId === Number(row.snapshot.id)
                                ? (
                                    <CircularProgress
                                        size={16}
                                        thickness={5}
                                    />
                                )
                                : (
                                    <PictureAsPdfOutlined
                                        fontSize="small"
                                    />
                                )
                        }
                    </IconButton>
                </span>
            </Tooltip>
        )
        : null
}
<Tooltip title="View payroll details">

                                                                    <span>

                                                                        <IconButton
                                                                            size="small"
                                                                            disabled={
                                                                                Boolean(
                                                                                    row.error
                                                                                )
                                                                            }
                                                                            onClick={
                                                                                () =>
                                                                                    setSelectedRow(
                                                                                        row
                                                                                    )
                                                                            }
                                                                            sx={{
                                                                                color:
                                                                                    "#F97316",

                                                                                border:
                                                                                    "1px solid rgba(249,115,22,0.40)",

                                                                                borderRadius:
                                                                                    1.5,

                                                                                "&:hover": {
                                                                                    background:
                                                                                        "rgba(249,115,22,0.09)",
                                                                                },
                                                                            }}
                                                                        >
                                                                            <VisibilityOutlined
                                                                                fontSize="small"
                                                                            />
                                                                        </IconButton>

                                                                    </span>

                                                                </Tooltip>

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


                <Dialog
                    open={
                        Boolean(
                            selectedRow
                        )
                    }
                    onClose={
                        () =>
                            setSelectedRow(
                                null
                            )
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

                                    fontSize:
                                        18,

                                    fontWeight:
                                        900,
                                }}
                            >
                                Payroll Details
                            </Typography>


                            <Typography
                                sx={{
                                    color:
                                        "#F97316",

                                    fontSize:
                                        11,

                                    fontWeight:
                                        750,

                                    mt:
                                        0.25,
                                }}
                            >
                                {
                                    selectedRow
                                        ? `${selectedRow.employee.employee_code} • ${selectedRow.employee.full_name} • ${monthNames[month - 1]} ${year}`
                                        : ""
                                }
                            </Typography>

                        </Box>


                        <IconButton
                            onClick={
                                () =>
                                    setSelectedRow(
                                        null
                                    )
                            }
                            sx={{
                                color:
                                    "#CBD5E1",
                            }}
                        >
                            <CloseOutlined />
                        </IconButton>

                    </DialogTitle>


                    <DialogContent
                        sx={{
                            pt:
                                "22px !important",

                            pb:
                                3,
                        }}
                    >

                        {
                            selectedRow
                            &&
                            selectedValues
                                ? (
                                    <>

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
                                                },

                                                gap:
                                                    1.1,
                                            }}
                                        >

                                            {
                                                [
                                                    [
                                                        "Basic Salary",
                                                        `৳ ${formatMoney(selectedValues.basic)}`,
                                                        "#A78BFA",
                                                    ],

                                                    [
                                                        "Overtime",
                                                        `${formatMoney(selectedValues.overtimeHours)} hr • ৳ ${formatMoney(selectedValues.overtime)}`,
                                                        "#60A5FA",
                                                    ],

                                                    [
                                                        "Breakfast",
                                                        `৳ ${formatMoney(selectedValues.breakfast)}`,
                                                        "#FBBF24",
                                                    ],

                                                    [
                                                        "Namaz Bonus",
                                                        `৳ ${formatMoney(selectedValues.namaz)}`,
                                                        "#34D399",
                                                    ],

                                                    [
                                                        "Gross Salary",
                                                        `৳ ${formatMoney(selectedValues.gross)}`,
                                                        "#38BDF8",
                                                    ],

                                                    [
                                                        "Total Deduction",
                                                        `৳ ${formatMoney(selectedValues.deduction)}`,
                                                        "#F87171",
                                                    ],

                                                    [
                                                        "Net Salary",
                                                        `৳ ${formatMoney(selectedValues.net)}`,
                                                        "#F97316",
                                                    ],

                                                    [
                                                        "Status",
                                                        selectedRow.snapshot
                                                            ? "Finalized"
                                                            : "Live Preview",
                                                        selectedRow.snapshot
                                                            ? "#34D399"
                                                            : "#38BDF8",
                                                    ],
                                                ].map(
                                                    (
                                                        [
                                                            label,
                                                            value,
                                                            color,
                                                        ]
                                                    ) => (

                                                        <Paper
                                                            key={
                                                                label
                                                            }
                                                            elevation={0}
                                                            sx={{
                                                                p:
                                                                    1.4,

                                                                minHeight:
                                                                    82,

                                                                borderRadius:
                                                                    2,

                                                                border:
                                                                    `1px solid ${color}2F`,

                                                                background:
                                                                    `${color}08`,
                                                            }}
                                                        >

                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#718096",

                                                                    fontSize:
                                                                        10,

                                                                    fontWeight:
                                                                        750,
                                                                }}
                                                            >
                                                                {label}
                                                            </Typography>


                                                            <Typography
                                                                sx={{
                                                                    color,

                                                                    fontSize:
                                                                        15,

                                                                    fontWeight:
                                                                        900,

                                                                    mt:
                                                                        0.7,
                                                                }}
                                                            >
                                                                {value}
                                                            </Typography>

                                                        </Paper>

                                                    )
                                                )
                                            }

                                        </Box>


                                        <Typography
                                            sx={{
                                                color:
                                                    "#F87171",

                                                fontSize:
                                                    10.5,

                                                fontWeight:
                                                    850,

                                                letterSpacing:
                                                    1.1,

                                                mt:
                                                    2.2,

                                                mb:
                                                    1,
                                            }}
                                        >
                                            ATTENDANCE & DEDUCTION AUDIT
                                        </Typography>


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
                                                        "repeat(3, minmax(0,1fr))",
                                                },

                                                gap:
                                                    1.1,
                                            }}
                                        >

                                            {
                                                [
                                                    [
                                                        "Paid Leave",
                                                        `${selectedValues.paidLeave} day • ৳ 0`,
                                                        "#A78BFA",
                                                    ],

                                                    [
                                                        "Unpaid Leave",
                                                        `${selectedValues.unpaidLeave} day • ৳ ${formatMoney(selectedValues.unpaidDeduction)}`,
                                                        "#F97316",
                                                    ],

                                                    [
                                                        "Absent",
                                                        `${selectedValues.absent} day • ৳ ${formatMoney(selectedValues.absentDeduction)}`,
                                                        "#FB7185",
                                                    ],

                                                    [
                                                        "Automatic Deduction",
                                                        `৳ ${formatMoney(selectedValues.automaticDeduction)}`,
                                                        "#F87171",
                                                    ],

                                                    [
                                                        "Manual Deduction",
                                                        `৳ ${formatMoney(selectedValues.manualDeduction)}`,
                                                        "#FBBF24",
                                                    ],

                                                    [
                                                        "OT Breakdown",
                                                        `Normal ${formatMoney(selectedValues.normalOt)}h • Holiday ${formatMoney(selectedValues.holidayOt)}h`,
                                                        "#60A5FA",
                                                    ],
                                                ].map(
                                                    (
                                                        [
                                                            label,
                                                            value,
                                                            color,
                                                        ]
                                                    ) => (

                                                        <Paper
                                                            key={
                                                                label
                                                            }
                                                            elevation={0}
                                                            sx={{
                                                                p:
                                                                    1.3,

                                                                minHeight:
                                                                    72,

                                                                borderRadius:
                                                                    2,

                                                                border:
                                                                    `1px solid ${color}28`,

                                                                background:
                                                                    `${color}07`,
                                                            }}
                                                        >

                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#718096",

                                                                    fontSize:
                                                                        10,

                                                                    fontWeight:
                                                                        750,
                                                                }}
                                                            >
                                                                {label}
                                                            </Typography>


                                                            <Typography
                                                                sx={{
                                                                    color,

                                                                    fontSize:
                                                                        13,

                                                                    fontWeight:
                                                                        850,

                                                                    mt:
                                                                        0.65,
                                                                }}
                                                            >
                                                                {value}
                                                            </Typography>

                                                        </Paper>

                                                    )
                                                )
                                            }

                                        </Box>

                                        <Typography
                                            sx={{
                                                color:
                                                    "#60A5FA",

                                                fontSize:
                                                    10.5,

                                                fontWeight:
                                                    850,

                                                letterSpacing:
                                                    1.1,

                                                mt:
                                                    2.2,

                                                mb:
                                                    1,
                                            }}
                                        >
                                            FINALIZED PAYROLL HISTORY
                                        </Typography>


                                        <Paper
                                            elevation={0}
                                            sx={{
                                                overflow:
                                                    "hidden",

                                                borderRadius:
                                                    2.2,

                                                border:
                                                    "1px solid rgba(96,165,250,0.16)",

                                                background:
                                                    "rgba(15,23,42,0.45)",
                                            }}
                                        >

                                            <TableContainer
                                                sx={{
                                                    maxHeight:
                                                        265,
                                                }}
                                            >

                                                <Table
                                                    size="small"
                                                    stickyHeader
                                                >

                                                    <TableHead>

                                                        <TableRow>

                                                            {
                                                                [
                                                                    "Period",
                                                                    "Gross",
                                                                    "Deduction",
                                                                    "Net",
                                                                    "Finalized At",
                                                                    "Note",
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
                                                                                    "Gross",
                                                                                    "Deduction",
                                                                                    "Net",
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
                                                                                    10,

                                                                                fontWeight:
                                                                                    800,

                                                                                whiteSpace:
                                                                                    "nowrap",

                                                                                background:
                                                                                    "#111D2D",

                                                                                borderColor:
                                                                                    "rgba(148,163,184,0.10)",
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
                                                            selectedRow.history.length ===
                                                                0
                                                                ? (

                                                                    <TableRow>

                                                                        <TableCell
                                                                            colSpan={6}
                                                                            align="center"
                                                                            sx={{
                                                                                py:
                                                                                    3,

                                                                                color:
                                                                                    "#718096",

                                                                                fontSize:
                                                                                    11,

                                                                                borderBottom:
                                                                                    "none",
                                                                            }}
                                                                        >
                                                                            No finalized payroll history yet.
                                                                        </TableCell>

                                                                    </TableRow>

                                                                )
                                                                : selectedRow.history
                                                                    .slice(
                                                                        0,
                                                                        12
                                                                    )
                                                                    .map(
                                                                        (
                                                                            item:
                                                                                any
                                                                        ) => {

                                                                            const historyMonth =
                                                                                Math.max(
                                                                                    1,
                                                                                    Math.min(
                                                                                        12,
                                                                                        Number(
                                                                                            item.payroll_month
                                                                                            ||
                                                                                            1
                                                                                        )
                                                                                    )
                                                                                );


                                                                            return (

                                                                                <TableRow
                                                                                    key={
                                                                                        item.id
                                                                                    }
                                                                                >

                                                                                    <TableCell
                                                                                        sx={{
                                                                                            color:
                                                                                                "#E2E8F0",

                                                                                            fontSize:
                                                                                                10.5,

                                                                                            fontWeight:
                                                                                                750,

                                                                                            borderColor:
                                                                                                "rgba(148,163,184,0.08)",

                                                                                            whiteSpace:
                                                                                                "nowrap",
                                                                                        }}
                                                                                    >
                                                                                        {
                                                                                            `${monthNames[historyMonth - 1]} ${item.payroll_year}`
                                                                                        }
                                                                                    </TableCell>


                                                                                    <TableCell
                                                                                        align="right"
                                                                                        sx={{
                                                                                            color:
                                                                                                "#38BDF8",

                                                                                            fontSize:
                                                                                                10.5,

                                                                                            fontWeight:
                                                                                                750,

                                                                                            borderColor:
                                                                                                "rgba(148,163,184,0.08)",

                                                                                            whiteSpace:
                                                                                                "nowrap",
                                                                                        }}
                                                                                    >
                                                                                        {"৳"}{" "}
                                                                                        {
                                                                                            formatMoney(
                                                                                                item.gross_salary
                                                                                            )
                                                                                        }
                                                                                    </TableCell>


                                                                                    <TableCell
                                                                                        align="right"
                                                                                        sx={{
                                                                                            color:
                                                                                                "#F87171",

                                                                                            fontSize:
                                                                                                10.5,

                                                                                            fontWeight:
                                                                                                750,

                                                                                            borderColor:
                                                                                                "rgba(148,163,184,0.08)",

                                                                                            whiteSpace:
                                                                                                "nowrap",
                                                                                        }}
                                                                                    >
                                                                                        {"৳"}{" "}
                                                                                        {
                                                                                            formatMoney(
                                                                                                item.deduction
                                                                                            )
                                                                                        }
                                                                                    </TableCell>


                                                                                    <TableCell
                                                                                        align="right"
                                                                                        sx={{
                                                                                            color:
                                                                                                "#34D399",

                                                                                            fontSize:
                                                                                                10.5,

                                                                                            fontWeight:
                                                                                                800,

                                                                                            borderColor:
                                                                                                "rgba(148,163,184,0.08)",

                                                                                            whiteSpace:
                                                                                                "nowrap",
                                                                                        }}
                                                                                    >
                                                                                        {"৳"}{" "}
                                                                                        {
                                                                                            formatMoney(
                                                                                                item.net_salary
                                                                                            )
                                                                                        }
                                                                                    </TableCell>


                                                                                    <TableCell
                                                                                        sx={{
                                                                                            color:
                                                                                                "#94A3B8",

                                                                                            fontSize:
                                                                                                10,

                                                                                            borderColor:
                                                                                                "rgba(148,163,184,0.08)",

                                                                                            whiteSpace:
                                                                                                "nowrap",
                                                                                        }}
                                                                                    >
                                                                                        {
                                                                                            String(
                                                                                                item.created_at
                                                                                                ??
                                                                                                "—"
                                                                                            )
                                                                                        }
                                                                                    </TableCell>


                                                                                    <TableCell
                                                                                        sx={{
                                                                                            color:
                                                                                                "#94A3B8",

                                                                                            fontSize:
                                                                                                10,

                                                                                            borderColor:
                                                                                                "rgba(148,163,184,0.08)",

                                                                                            maxWidth:
                                                                                                220,

                                                                                            overflow:
                                                                                                "hidden",

                                                                                            textOverflow:
                                                                                                "ellipsis",

                                                                                            whiteSpace:
                                                                                                "nowrap",
                                                                                        }}
                                                                                    >
                                                                                        {
                                                                                            item.note
                                                                                            ||
                                                                                            "—"
                                                                                        }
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

                                    </>
                                )
                                : null
                        }

                    </DialogContent>

                </Dialog>

                {/* SPECTRA PAYROLL PHASE 3B BULK FINALIZE DIALOG V1 */}

                <Dialog
                    open={
                        bulkFinalizeOpen
                    }
                    onClose={
                        bulkFinalizeBusy
                            ? undefined
                            : closeBulkFinalize
                    }
                    fullWidth
                    maxWidth="md"
                    PaperProps={{
                        sx: {
                            borderRadius:
                                3,

                            border:
                                "1px solid rgba(52,211,153,0.22)",

                            background:
                                "#0D1827",

                            backgroundImage:
                                "none",
                        },
                    }}
                >

                    <DialogTitle
                        sx={{
                            borderBottom:
                                "1px solid rgba(148,163,184,0.11)",
                        }}
                    >

                        <Typography
                            sx={{
                                color:
                                    "#F8FAFC",

                                fontSize:
                                    17,

                                fontWeight:
                                    900,
                            }}
                        >
                            Bulk Finalize Payroll
                        </Typography>

                        <Typography
                            sx={{
                                color:
                                    "#F97316",

                                fontSize:
                                    10,

                                fontWeight:
                                    800,

                                mt:
                                    0.3,
                            }}
                        >
                            {
                                `${monthNames[month - 1]} ${year}`
                            }
                        </Typography>

                    </DialogTitle>


                    <DialogContent
                        sx={{
                            pt:
                                2.2,
                        }}
                    >

                        {
                            !bulkFinalizeResult
                                ? (
                                    <>

                                        <Box
                                            sx={{
                                                display:
                                                    "grid",

                                                gridTemplateColumns: {
                                                    xs:
                                                        "1fr",

                                                    sm:
                                                        "repeat(4, minmax(0, 1fr))",
                                                },

                                                gap:
                                                    1,

                                                mb:
                                                    1.5,
                                            }}
                                        >

                                            {
                                                [
                                                    [
                                                        "Selected",
                                                        String(
                                                            bulkSelectedRows.length
                                                        ),
                                                        "#A78BFA",
                                                    ],

                                                    [
                                                        "Gross",
                                                        `৳ ${formatMoney(bulkSelectedTotals.gross)}`,
                                                        "#38BDF8",
                                                    ],

                                                    [
                                                        "Auto Deduction",
                                                        `৳ ${formatMoney(bulkSelectedTotals.deduction)}`,
                                                        "#F87171",
                                                    ],

                                                    [
                                                        "Net",
                                                        `৳ ${formatMoney(bulkSelectedTotals.net)}`,
                                                        "#34D399",
                                                    ],
                                                ].map(
                                                    (
                                                        [
                                                            label,
                                                            value,
                                                            color,
                                                        ]
                                                    ) => (

                                                        <Paper
                                                            key={
                                                                label
                                                            }
                                                            elevation={0}
                                                            sx={{
                                                                p:
                                                                    1.25,

                                                                borderRadius:
                                                                    2,

                                                                border:
                                                                    `1px solid ${color}2D`,

                                                                background:
                                                                    `${color}08`,
                                                            }}
                                                        >

                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#718096",

                                                                    fontSize:
                                                                        9.5,

                                                                    fontWeight:
                                                                        750,
                                                                }}
                                                            >
                                                                {label}
                                                            </Typography>

                                                            <Typography
                                                                sx={{
                                                                    color,

                                                                    fontSize:
                                                                        15,

                                                                    fontWeight:
                                                                        900,

                                                                    mt:
                                                                        0.4,
                                                                }}
                                                            >
                                                                {value}
                                                            </Typography>

                                                        </Paper>

                                                    )
                                                )
                                            }

                                        </Box>


                                        <Paper
                                            elevation={0}
                                            sx={{
                                                p:
                                                    1.3,

                                                mb:
                                                    1.5,

                                                borderRadius:
                                                    2,

                                                border:
                                                    "1px solid rgba(249,115,22,0.25)",

                                                background:
                                                    "rgba(249,115,22,0.06)",
                                            }}
                                        >

                                            <Typography
                                                sx={{
                                                    color:
                                                        "#FDBA74",

                                                    fontSize:
                                                        10.5,

                                                    lineHeight:
                                                        1.6,

                                                    fontWeight:
                                                        700,
                                                }}
                                            >
                                                Bulk mode uses Manual Deduction = ৳0.
                                                Use the individual Finalize action for an
                                                employee who needs a manual deduction.
                                                Each selected payroll is finalized independently.
                                            </Typography>

                                        </Paper>


                                        <TextField
                                            fullWidth
                                            multiline
                                            minRows={2}
                                            size="small"
                                            label="Bulk Payroll Note (Optional)"
                                            value={
                                                bulkFinalizeNote
                                            }
                                            disabled={
                                                bulkFinalizeBusy
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    setBulkFinalizeNote(
                                                        event.target.value
                                                    )
                                            }
                                            sx={{
                                                ...fieldSx,
                                            }}
                                        />

                                    </>
                                )
                                : (
                                    <>

                                        <Box
                                            sx={{
                                                display:
                                                    "grid",

                                                gridTemplateColumns: {
                                                    xs:
                                                        "1fr",

                                                    sm:
                                                        "repeat(3, minmax(0, 1fr))",
                                                },

                                                gap:
                                                    1,

                                                mb:
                                                    1.5,
                                            }}
                                        >

                                            {
                                                [
                                                    [
                                                        "Requested",
                                                        bulkFinalizeResult.requested,
                                                        "#A78BFA",
                                                    ],

                                                    [
                                                        "Finalized",
                                                        bulkFinalizeResult.finalized,
                                                        "#34D399",
                                                    ],

                                                    [
                                                        "Failed",
                                                        bulkFinalizeResult.failed,
                                                        "#F87171",
                                                    ],
                                                ].map(
                                                    (
                                                        [
                                                            label,
                                                            value,
                                                            color,
                                                        ]
                                                    ) => (

                                                        <Paper
                                                            key={
                                                                label
                                                            }
                                                            elevation={0}
                                                            sx={{
                                                                p:
                                                                    1.2,

                                                                borderRadius:
                                                                    2,

                                                                border:
                                                                    `1px solid ${color}2D`,

                                                                background:
                                                                    `${color}08`,
                                                            }}
                                                        >

                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#718096",

                                                                    fontSize:
                                                                        9.5,

                                                                    fontWeight:
                                                                        750,
                                                                }}
                                                            >
                                                                {label}
                                                            </Typography>

                                                            <Typography
                                                                sx={{
                                                                    color,

                                                                    fontSize:
                                                                        17,

                                                                    fontWeight:
                                                                        900,
                                                                }}
                                                            >
                                                                {String(value)}
                                                            </Typography>

                                                        </Paper>

                                                    )
                                                )
                                            }

                                        </Box>


                                        <Box
                                            sx={{
                                                display:
                                                    "grid",

                                                gap:
                                                    0.8,

                                                maxHeight:
                                                    280,

                                                overflowY:
                                                    "auto",
                                            }}
                                        >

                                            {
                                                (
                                                    Array.isArray(
                                                        bulkFinalizeResult.results
                                                    )
                                                        ? bulkFinalizeResult.results
                                                        : []
                                                ).map(
                                                    (
                                                        item:
                                                            any
                                                    ) => (

                                                        <Paper
                                                            key={
                                                                item.employee_id
                                                            }
                                                            elevation={0}
                                                            sx={{
                                                                p:
                                                                    1.1,

                                                                borderRadius:
                                                                    1.8,

                                                                border:
                                                                    item.ok
                                                                        ? "1px solid rgba(52,211,153,0.22)"
                                                                        : "1px solid rgba(248,113,113,0.22)",

                                                                background:
                                                                    item.ok
                                                                        ? "rgba(52,211,153,0.05)"
                                                                        : "rgba(248,113,113,0.05)",
                                                            }}
                                                        >

                                                            <Box
                                                                sx={{
                                                                    display:
                                                                        "flex",

                                                                    alignItems:
                                                                        "center",

                                                                    justifyContent:
                                                                        "space-between",

                                                                    gap:
                                                                        1,
                                                                }}
                                                            >

                                                                <Box>

                                                                    <Typography
                                                                        sx={{
                                                                            color:
                                                                                "#E2E8F0",

                                                                            fontSize:
                                                                                10.5,

                                                                            fontWeight:
                                                                                800,
                                                                        }}
                                                                    >
                                                                        {
                                                                            item.full_name
                                                                            ||
                                                                            `Employee ${item.employee_id}`
                                                                        }
                                                                    </Typography>

                                                                    <Typography
                                                                        sx={{
                                                                            color:
                                                                                "#718096",

                                                                            fontSize:
                                                                                9.5,
                                                                        }}
                                                                    >
                                                                        {
                                                                            item.ok
                                                                                ? `Snapshot #${item.snapshot_id}`
                                                                                : item.error
                                                                        }
                                                                    </Typography>

                                                                </Box>


                                                                <Chip
                                                                    size="small"
                                                                    label={
                                                                        item.ok
                                                                            ? "Finalized"
                                                                            : "Failed"
                                                                    }
                                                                    sx={{
                                                                        color:
                                                                            item.ok
                                                                                ? "#34D399"
                                                                                : "#F87171",

                                                                        background:
                                                                            item.ok
                                                                                ? "rgba(52,211,153,0.08)"
                                                                                : "rgba(248,113,113,0.08)",

                                                                        border:
                                                                            item.ok
                                                                                ? "1px solid rgba(52,211,153,0.24)"
                                                                                : "1px solid rgba(248,113,113,0.24)",

                                                                        fontWeight:
                                                                            800,
                                                                    }}
                                                                />

                                                            </Box>

                                                        </Paper>

                                                    )
                                                )
                                            }

                                        </Box>

                                    </>
                                )
                        }


                        {
                            bulkFinalizeError
                                ? (

                                    <Typography
                                        sx={{
                                            color:
                                                "#FCA5A5",

                                            fontSize:
                                                10.5,

                                            fontWeight:
                                                750,

                                            mt:
                                                1.4,
                                        }}
                                    >
                                        {bulkFinalizeError}
                                    </Typography>

                                )
                                : null
                        }

                    </DialogContent>


                    <DialogActions
                        sx={{
                            px:
                                3,

                            pb:
                                2,

                            pt:
                                1,
                        }}
                    >

                        <Button
                            disabled={
                                bulkFinalizeBusy
                            }
                            onClick={
                                closeBulkFinalize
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
                                bulkFinalizeResult
                                    ? "Close"
                                    : "Cancel"
                            }
                        </Button>


                        {
                            !bulkFinalizeResult
                                ? (

                                    <Button
                                        variant="contained"
                                        disabled={
                                            bulkFinalizeBusy
                                            ||
                                            !isSuperAdmin
                                            ||
                                            bulkSelectedRows.length ===
                                                0
                                        }
                                        onClick={
                                            confirmBulkFinalize
                                        }
                                        startIcon={
                                            <PaymentsOutlined
                                                fontSize="small"
                                            />
                                        }
                                        sx={{
                                            color:
                                                "#04130D",

                                            background:
                                                "#34D399",

                                            textTransform:
                                                "none",

                                            fontWeight:
                                                900,

                                            "&:hover": {
                                                background:
                                                    "#6EE7B7",
                                            },
                                        }}
                                    >
                                        {
                                            bulkFinalizeBusy
                                                ? "Finalizing..."
                                                : `Finalize ${bulkSelectedRows.length} Payroll`
                                        }
                                    </Button>

                                )
                                : null
                        }

                    </DialogActions>

                </Dialog>

                {/* SPECTRA PAYROLL PHASE 2A FINALIZE DIALOG */}

                <Dialog
                    open={
                        Boolean(
                            finalizeRow
                        )
                    }
                    onClose={
                        finalizeBusy
                            ? undefined
                            : closeFinalize
                    }
                    fullWidth
                    maxWidth="sm"
                    PaperProps={{
                        sx: {
                            borderRadius:
                                3,

                            border:
                                "1px solid rgba(52,211,153,0.20)",

                            background:
                                "#0D1827",

                            backgroundImage:
                                "none",

                            overflow:
                                "hidden",
                        },
                    }}
                >

                    <DialogTitle
                        sx={{
                            borderBottom:
                                "1px solid rgba(148,163,184,0.11)",

                            pb:
                                1.4,
                        }}
                    >

                        <Box
                            sx={{
                                display:
                                    "flex",

                                alignItems:
                                    "center",

                                justifyContent:
                                    "space-between",

                                gap:
                                    1,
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
                                            900,
                                    }}
                                >
                                    Finalize Payroll
                                </Typography>


                                <Typography
                                    sx={{
                                        color:
                                            "#34D399",

                                        fontSize:
                                            10.5,

                                        fontWeight:
                                            750,

                                        mt:
                                            0.3,
                                    }}
                                >
                                    {
                                        finalizeRow
                                            ? `${finalizeRow.employee.employee_code} • ${finalizeRow.employee.full_name} • ${monthNames[month - 1]} ${year}`
                                            : ""
                                    }
                                </Typography>

                            </Box>


                            <IconButton
                                onClick={
                                    closeFinalize
                                }
                                disabled={
                                    finalizeBusy
                                }
                                sx={{
                                    color:
                                        "#CBD5E1",
                                }}
                            >
                                <CloseOutlined />
                            </IconButton>

                        </Box>

                    </DialogTitle>


                    <DialogContent
                        sx={{
                            pt:
                                "20px !important",

                            pb:
                                1,
                        }}
                    >

                        {
                            finalizeRow
                            &&
                            finalizeValues
                                ? (
                                    <>

                                        <Paper
                                            elevation={0}
                                            sx={{
                                                p:
                                                    1.3,

                                                mb:
                                                    1.4,

                                                borderRadius:
                                                    2,

                                                border:
                                                    "1px solid rgba(249,115,22,0.22)",

                                                background:
                                                    "rgba(249,115,22,0.06)",
                                            }}
                                        >

                                            <Typography
                                                sx={{
                                                    color:
                                                        "#FDBA74",

                                                    fontSize:
                                                        11,

                                                    lineHeight:
                                                        1.55,

                                                    fontWeight:
                                                        650,
                                                }}
                                            >
                                                Finalization creates an immutable monthly payroll snapshot. The same employee and month cannot be finalized twice.
                                            </Typography>

                                        </Paper>


                                        <Box
                                            sx={{
                                                display:
                                                    "grid",

                                                gridTemplateColumns: {
                                                    xs:
                                                        "1fr",

                                                    sm:
                                                        "repeat(2, minmax(0,1fr))",
                                                },

                                                gap:
                                                    1,
                                            }}
                                        >

                                            {
                                                [
                                                    [
                                                        "Gross Salary",
                                                        `৳ ${formatMoney(finalizeValues.gross)}`,
                                                        "#38BDF8",
                                                    ],

                                                    [
                                                        "Automatic Deduction",
                                                        `৳ ${formatMoney(finalizeAutomaticValue)}`,
                                                        "#F87171",
                                                    ],

                                                    [
                                                        "Total Deduction",
                                                        `৳ ${formatMoney(finalizeTotalValue)}`,
                                                        "#FB7185",
                                                    ],

                                                    [
                                                        "Net Salary",
                                                        `৳ ${formatMoney(finalizeNetValue)}`,
                                                        "#34D399",
                                                    ],
                                                ].map(
                                                    (
                                                        [
                                                            label,
                                                            value,
                                                            color,
                                                        ]
                                                    ) => (

                                                        <Paper
                                                            key={
                                                                label
                                                            }
                                                            elevation={0}
                                                            sx={{
                                                                p:
                                                                    1.25,

                                                                minHeight:
                                                                    72,

                                                                borderRadius:
                                                                    2,

                                                                border:
                                                                    `1px solid ${color}28`,

                                                                background:
                                                                    `${color}07`,
                                                            }}
                                                        >

                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#718096",

                                                                    fontSize:
                                                                        10,

                                                                    fontWeight:
                                                                        750,
                                                                }}
                                                            >
                                                                {label}
                                                            </Typography>


                                                            <Typography
                                                                sx={{
                                                                    color,

                                                                    fontSize:
                                                                        14,

                                                                    fontWeight:
                                                                        900,

                                                                    mt:
                                                                        0.65,
                                                                }}
                                                            >
                                                                {value}
                                                            </Typography>

                                                        </Paper>

                                                    )
                                                )
                                            }

                                        </Box>


                                        <TextField
                                            fullWidth
                                            size="small"
                                            label="Manual Deduction"
                                            value={
                                                finalizeManualDeduction
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    setFinalizeManualDeduction(
                                                        event.target.value
                                                    )
                                            }
                                            inputProps={{
                                                inputMode:
                                                    "decimal",
                                            }}
                                            sx={{
                                                ...fieldSx,

                                                mt:
                                                    1.4,
                                            }}
                                        />


                                        <TextField
                                            fullWidth
                                            multiline
                                            minRows={2}
                                            maxRows={4}
                                            label="Payroll Note"
                                            placeholder="Optional note for this finalized payroll..."
                                            value={
                                                finalizeNote
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    setFinalizeNote(
                                                        event.target.value
                                                    )
                                            }
                                            sx={{
                                                ...fieldSx,

                                                mt:
                                                    1.2,
                                            }}
                                        />


                                        {
                                            finalizeError
                                                ? (

                                                    <Paper
                                                        elevation={0}
                                                        sx={{
                                                            p:
                                                                1.15,

                                                            mt:
                                                                1.2,

                                                            borderRadius:
                                                                2,

                                                            border:
                                                                "1px solid rgba(248,113,113,0.25)",

                                                            background:
                                                                "rgba(248,113,113,0.06)",

                                                            color:
                                                                "#FCA5A5",

                                                            fontSize:
                                                                10.5,

                                                            fontWeight:
                                                                650,
                                                        }}
                                                    >
                                                        {finalizeError}
                                                    </Paper>

                                                )
                                                : null
                                        }

                                    </>
                                )
                                : null
                        }

                    </DialogContent>


                    <DialogActions
                        sx={{
                            px:
                                3,

                            py:
                                2,

                            borderTop:
                                "1px solid rgba(148,163,184,0.10)",
                        }}
                    >

                        <Button
                            onClick={
                                closeFinalize
                            }
                            disabled={
                                finalizeBusy
                            }
                            sx={{
                                color:
                                    "#CBD5E1",

                                textTransform:
                                    "none",

                                fontWeight:
                                    750,
                            }}
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            startIcon={
                                finalizeBusy
                                    ? (
                                        <CircularProgress
                                            size={15}
                                            sx={{
                                                color:
                                                    "inherit",
                                            }}
                                        />
                                    )
                                    : (
                                        <PaymentsOutlined />
                                    )
                            }
                            onClick={
                                () =>
                                    void confirmFinalize()
                            }
                            disabled={
                                finalizeBusy
                                ||
                                !finalizeRow
                                ||
                                !isSuperAdmin
                            }
                            sx={{
                                minWidth:
                                    150,

                                borderRadius:
                                    2,

                                textTransform:
                                    "none",

                                fontWeight:
                                    900,

                                color:
                                    "#052E24",

                                background:
                                    "#34D399",

                                "&:hover": {
                                    background:
                                        "#2DD4BF",
                                },
                            }}
                        >
                            {
                                finalizeBusy
                                    ? "Finalizing..."
                                    : "Finalize Payroll"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>

            </Box>

        
            {/* SPECTRA PAYROLL PAYSLIP SUCCESS DIALOG UI V1 */}
            <Dialog
                open={payslipSavedDialog.open}
                onClose={() =>
                    setPayslipSavedDialog({
                        open: false,
                        path: "",
                    })
                }
                fullWidth
                maxWidth="sm"
                PaperProps={{
                    sx: {
                        bgcolor: "#0F151D",
                        color: "#F8FAFC",
                        border: "1px solid rgba(148,163,184,0.18)",
                        borderRadius: "18px",
                        overflow: "hidden",
                        boxShadow: "0 24px 70px rgba(0,0,0,0.55)",
                    },
                }}
            >
                <div
                    style={{
                        height: 5,
                        background: "#F97316",
                    }}
                />

                <DialogTitle sx={{ px: 3, pt: 3, pb: 1 }}>
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 14,
                        }}
                    >
                        <div
                            style={{
                                width: 46,
                                height: 46,
                                borderRadius: "50%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: "rgba(34,197,94,0.10)",
                                border: "1px solid rgba(34,197,94,0.30)",
                                color: "#22C55E",
                                fontSize: 13,
                                fontWeight: 900,
                            }}
                        >
                            OK
                        </div>

                        <div>
                            <Typography
                                sx={{
                                    color: "#F8FAFC",
                                    fontSize: 20,
                                    fontWeight: 900,
                                }}
                            >
                                Payslip Saved
                            </Typography>

                            <Typography
                                sx={{
                                    mt: 0.35,
                                    color: "#94A3B8",
                                    fontSize: 12.5,
                                }}
                            >
                                PDF generated successfully
                            </Typography>
                        </div>
                    </div>
                </DialogTitle>

                <DialogContent
                    sx={{
                        px: 3,
                        pt: "14px !important",
                    }}
                >
                    <Typography
                        sx={{
                            mb: 1,
                            color: "#64748B",
                            fontSize: 11,
                            fontWeight: 800,
                            letterSpacing: 0.8,
                            textTransform: "uppercase",
                        }}
                    >
                        Saved to
                    </Typography>

                    <div
                        style={{
                            padding: "13px 14px",
                            borderRadius: 10,
                            background: "#111A24",
                            border: "1px solid rgba(148,163,184,0.16)",
                            color: "#CBD5E1",
                            fontFamily: "Consolas, monospace",
                            fontSize: 12,
                            lineHeight: 1.55,
                            wordBreak: "break-all",
                        }}
                    >
                        {payslipSavedDialog.path || "Payslip PDF saved successfully."}
                    </div>
                </DialogContent>

                <DialogActions
                    sx={{
                        px: 3,
                        pt: 2,
                        pb: 3,
                    }}
                >
                    <button
                        type="button"
                        onClick={() =>
                            setPayslipSavedDialog({
                                open: false,
                                path: "",
                            })
                        }
                        style={{
                            minWidth: 108,
                            height: 39,
                            padding: "0 22px",
                            border: 0,
                            borderRadius: 9,
                            background: "#F97316",
                            color: "#FFFFFF",
                            fontSize: 13,
                            fontWeight: 800,
                            cursor: "pointer",
                        }}
                    >
                        Done
                    </button>
                </DialogActions>
            </Dialog>
</DashboardLayout>

    );

}