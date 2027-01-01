/* SPECTRA EMPLOYEE EXACT PAYMENT KPI V15 */
/* SPECTRA PAYROLL DEDUCTION AUDIT UI V1 */
import { TakaText } from "../../components/common/TakaSymbol";
import "../../styles/spectra-payment-kpi-unified.css";
import "../../styles/payments.css";
import {
    Alert,
    Box,
    Button,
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

import AddOutlined from "@mui/icons-material/AddOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import RefreshOutlined from "@mui/icons-material/RefreshOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import PersonOffOutlined from "@mui/icons-material/PersonOffOutlined";
import CloseOutlined from "@mui/icons-material/CloseOutlined";
import BadgeOutlined from "@mui/icons-material/BadgeOutlined";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import AccountBalanceWalletOutlined from "@mui/icons-material/AccountBalanceWalletOutlined";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import BusinessOutlined from "@mui/icons-material/BusinessOutlined";
import CloudUploadOutlined from "@mui/icons-material/CloudUploadOutlined";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    useSearchParams,
} from "react-router-dom";

import DashboardLayout
    from "../../components/layout/DashboardLayout";
import DashboardSidebar
    from "../dashboard/DashboardSidebar";
import DashboardHeader
    from "../dashboard/DashboardHeader";
import PersonPhotoField
    from "../../components/common/PersonPhotoField";

import {
    Employee,
    EmployeeInput,
    EmployeeService,
} from "../../services/EmployeeService";


/* ============================================================
   SPECTRA EMPLOYEES UI V1
============================================================ */


type DialogMode =
    | "create"
    | "edit"
    | "view"
    | null;


type EmployeeFormState = {

    employee_code: string;

    first_name: string;
    last_name: string;

    father_name: string;
    mother_name: string;

    gender:
        | "Male"
        | "Female"
        | "Other";

    marital_status:
        | "Single"
        | "Married"
        | "Divorced"
        | "Widowed";

    date_of_birth: string;

    mobile: string;
    email: string;
    nid: string;

    emergency_contact_name: string;
    emergency_contact_number: string;

    department: string;
    designation: string;
    employment_type: string;

    joining_date: string;

    basic_salary: string;
    overtime_rate: string;
    allowance: string;
    bonus: string;
    advance_balance: string;
};


const today =
    () => {
        const date =
            new Date();

        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    };


const emptyForm =
    (): EmployeeFormState => ({

        employee_code:
            "",

        first_name:
            "",

        last_name:
            "",

        father_name:
            "",

        mother_name:
            "",

        gender:
            "Male",

        marital_status:
            "Single",

        date_of_birth:
            "",

        mobile:
            "",

        email:
            "",

        nid:
            "",

        emergency_contact_name:
            "",

        emergency_contact_number:
            "",

        department:
            "",

        designation:
            "",

        employment_type:
            "Full Time",

        joining_date:
            today(),

        basic_salary:
            "",

        overtime_rate:
            "",

        allowance:
            "20",

        bonus:
            "10",

        advance_balance:
            "0",
    });


const formatMoney =
    (
        value:
            number
            |
            string
            |
            null
            |
            undefined
    ) => {

        const amount =
            Number(
                value
                ||
                0
            );


        return amount.toLocaleString(
            "en-BD",
            {
                minimumFractionDigits:
                    0,

                maximumFractionDigits:
                    2,
            }
        );
    };


const isActive =
    (
        employee: Employee
    ) =>
        employee.is_active ===
            true
        ||
        employee.is_active ===
            1;


function nextEmployeeCode(
    employees: Employee[]
): string {

    let highest =
        0;


    for (
        const employee
        of employees
    ) {

        const match =
            String(
                employee.employee_code
                ||
                ""
            ).match(
                /(\d+)$/
            );


        if (
            !match
        ) {

            continue;
        }


        const value =
            Number(
                match[1]
            );


        if (
            Number.isFinite(value)
            &&
            value >
                highest
        ) {

            highest =
                value;
        }
    }


    return (
        "EMP-"
        +
        String(
            highest
            +
            1
        ).padStart(
            6,
            "0"
        )
    );
}


const fieldSx = {

    /* SPECTRA EMPLOYEE NUMBER SPINNER HIDE V1 */

    "& input[type=number]": {

        MozAppearance:
            "textfield",
    },

    "& input[type=number]::-webkit-outer-spin-button, & input[type=number]::-webkit-inner-spin-button": {

        WebkitAppearance:
            "none",

        margin:
            0,
    },

    "& .MuiOutlinedInput-root": {

        background:
            "rgba(15,23,42,0.72)",

        "& fieldset": {

            borderColor:
                "rgba(148,163,184,0.22)",
        },

        "&:hover fieldset": {

            borderColor:
                "rgba(148,163,184,0.42)",
        },

        "&.Mui-focused fieldset": {

            borderColor:
                "#F97316",
        },
    },
};


export default function EmployeesPage() {


    const [
        searchParams,
        setSearchParams,
    ] =
        useSearchParams();


    const [
        employees,
        setEmployees,
    ] =
        useState<
            Employee[]
        >(
            []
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
        useState(
            "All"
        );


    const [
        dialogMode,
        setDialogMode,
    ] =
        useState<
            DialogMode
        >(
            null
        );


    const [
        selected,
        setSelected,
    ] =
        useState<
            Employee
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
            EmployeeFormState
        >(
            emptyForm()
        );


    const [
        documentFile,
        setDocumentFile,
    ] =
        useState<
            File
            |
            null
        >(
            null
        );


    const [
        photoFile,
        setPhotoFile,
    ] = useState<File | null>(null);

    const [
        photoPreview,
        setPhotoPreview,
    ] = useState("");


    const [
        saving,
        setSaving,
    ] =
        useState(
            false
        );


    const [
        formError,
        setFormError,
    ] =
        useState(
            ""
        );


    /* ========================================================
       SPECTRA EMPLOYEE PAYROLL UI V1
    ======================================================== */

    const [
        payrollOpen,
        setPayrollOpen,
    ] =
        useState(
            false
        );


    const [
        payrollEmployee,
        setPayrollEmployee,
    ] =
        useState<
            Employee
            |
            null
        >(
            null
        );


    const [
        payrollYear,
        setPayrollYear,
    ] =
        useState(
            new Date().getFullYear()
        );


    const [
        payrollMonth,
        setPayrollMonth,
    ] =
        useState(
            new Date().getMonth()
            +
            1
        );


    const [
        payrollPreview,
        setPayrollPreview,
    ] =
        useState<any>(
            null
        );


    const [
        payrollHistory,
        setPayrollHistory,
    ] =
        useState<any[]>(
            []
        );


    const [
        yearlyBonus,
        setYearlyBonus,
    ] =
        useState<any>(
            null
        );


    const [
        payrollBusy,
        setPayrollBusy,
    ] =
        useState(
            false
        );


    const [
        payrollError,
        setPayrollError,
    ] =
        useState(
            ""
        );


    const [
        payrollDeduction,
        setPayrollDeduction,
    ] =
        useState(
            "0"
        );


    const [
        payrollNote,
        setPayrollNote,
    ] =
        useState(
            ""
        );


    const [
        yearlyInstallment,
        setYearlyInstallment,
    ] =
        useState(
            ""
        );


    const [
        yearlyInstallmentDate,
        setYearlyInstallmentDate,
    ] =
        useState(
            today()
        );


    const [
        yearlyInstallmentNote,
        setYearlyInstallmentNote,
    ] =
        useState(
            ""
        );



    /* ========================================================
       EMPLOYEE SALARY PAYMENT STATE V1
    ======================================================== */

    const [
        salaryPaymentOpen,
        setSalaryPaymentOpen,
    ] =
        useState(false);


    const [
        salaryPaymentEmployee,
        setSalaryPaymentEmployee,
    ] =
        useState<Employee | null>(
            null
        );


    const [
        salaryPaymentAmount,
        setSalaryPaymentAmount,
    ] =
        useState("");


    const [
        salaryPaymentType,
        setSalaryPaymentType,
    ] =
        useState("ADVANCE");


    const [
        salaryPaymentMethod,
        setSalaryPaymentMethod,
    ] =
        useState("Cash");


    const [
        salaryPaymentNote,
        setSalaryPaymentNote,
    ] =
        useState("");


    const [
        salaryPaymentDate,
        setSalaryPaymentDate,
    ] =
        useState(
            new Date()
                .toISOString()
                .split("T")[0]
        );


    const [
        salaryPaymentBusy,
        setSalaryPaymentBusy,
    ] =
        useState(false);


    const [
        salaryPaymentError,
        setSalaryPaymentError,
    ] =
        useState("");

    const loadEmployees =
        async () => {

            setLoading(
                true
            );

            setError(
                ""
            );


            try {

                const rows =
                    await EmployeeService.list();


                setEmployees(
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
                        : "Could not load employees."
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

            void loadEmployees();

        },
        []
    );


    const filteredEmployees =
        useMemo(
            () => {

                const term =
                    search
                        .trim()
                        .toLowerCase();


                return employees.filter(
                    (
                        employee
                    ) => {

                        const active =
                            isActive(
                                employee
                            );


                        if (
                            statusFilter ===
                                "Active"
                            &&
                            !active
                        ) {

                            return false;
                        }


                        if (
                            statusFilter ===
                                "Inactive"
                            &&
                            active
                        ) {

                            return false;
                        }


                        if (
                            !term
                        ) {

                            return true;
                        }


                        const searchable =
                            [
                                employee.employee_code,
                                employee.full_name,
                                employee.mobile,
                                employee.email,
                                employee.nid,
                                employee.department,
                                employee.designation,
                                employee.employment_type,
                            ]
                                .filter(
                                    Boolean
                                )
                                .join(
                                    " "
                                )
                                .toLowerCase();


                        return searchable.includes(
                            term
                        );
                    }
                );
            },
            [
                employees,
                search,
                statusFilter,
            ]
        );


    const activeEmployees =
        useMemo(
            () =>
                employees.filter(
                    isActive
                ),
            [
                employees,
            ]
        );


    const inactiveCount =
        employees.length
        -
        activeEmployees.length;


    const activeSalary =
        activeEmployees.reduce(
            (
                total,
                employee
            ) =>
                total
                +
                Number(
                    employee.basic_salary
                    ||
                    0
                ),
            0
        );


    const departmentCount =
        new Set(
            activeEmployees
                .map(
                    (
                        employee
                    ) =>
                        employee.department
                            ?.trim()
                )
                .filter(
                    Boolean
                )
        ).size;


    const openCreate =
        () => {

            const next =
                emptyForm();


            next.employee_code =
                nextEmployeeCode(
                    employees
                );


            setSelected(
                null
            );

            setDocumentFile(
                null
            );

            setPhotoFile(null);
            setPhotoPreview("");

            setForm(
                next
            );

            setFormError(
                ""
            );

            setDialogMode(
                "create"
            );
        };


    useEffect(
        () => {

            if (
                loading
                ||
                searchParams.get(
                    "new"
                ) !==
                    "1"
            ) {

                return;
            }


            openCreate();


            const nextParams =
                new URLSearchParams(
                    searchParams
                );


            nextParams.delete(
                "new"
            );


            setSearchParams(
                nextParams,
                {
                    replace:
                        true,
                }
            );

        },
        [
            loading,
            searchParams,
            setSearchParams,
        ]
    );


    const openView =
        (
            employee: Employee
        ) => {

            setSelected(
                employee
            );

            setPhotoFile(null);
            setPhotoPreview("");
            void EmployeeService.readPhoto(employee.id)
                .then(result => setPhotoPreview(
                    result?.data_url ?? ""
                ))
                .catch(() => setPhotoPreview(""));

            setDialogMode(
                "view"
            );
        };


    const openEdit =
        (
            employee: Employee
        ) => {

            setSelected(
                employee
            );

            setDocumentFile(
                null
            );

            setPhotoFile(null);
            setPhotoPreview("");
            void EmployeeService.readPhoto(employee.id)
                .then(result => setPhotoPreview(
                    result?.data_url ?? ""
                ))
                .catch(() => setPhotoPreview(""));


            setForm({
                employee_code:
                    employee.employee_code,

                first_name:
                    employee.first_name
                    ||
                    "",

                last_name:
                    employee.last_name
                    ||
                    "",

                father_name:
                    employee.father_name
                    ||
                    "",

                mother_name:
                    employee.mother_name
                    ||
                    "",

                gender:
                    employee.gender
                    ||
                    "Male",

                marital_status:
                    employee.marital_status
                    ||
                    "Single",

                date_of_birth:
                    String(
                        employee.date_of_birth
                        ||
                        ""
                    ).slice(
                        0,
                        10
                    ),

                mobile:
                    employee.mobile
                    ||
                    "",

                email:
                    employee.email
                    ||
                    "",

                nid:
                    employee.nid
                    ||
                    "",

                emergency_contact_name:
                    employee.emergency_contact_name
                    ||
                    "",

                emergency_contact_number:
                    employee.emergency_contact_number
                    ||
                    "",

                department:
                    employee.department
                    ||
                    "",

                designation:
                    employee.designation
                    ||
                    "",

                employment_type:
                    employee.employment_type
                    ||
                    "Full Time",

                joining_date:
                    String(
                        employee.joining_date
                        ||
                        ""
                    ).slice(
                        0,
                        10
                    ),

                basic_salary:
                    String(
                        employee.basic_salary
                        ??
                        ""
                    ),

                overtime_rate:
                    String(
                        employee.overtime_rate
                        ??
                        ""
                    ),

                advance_balance:
                    String(
                        employee.advance_balance
                        ??
                        0
                    ),

                allowance:
                    String(
                        Math.max(
                            0,
                            Number(employee.allowance ?? 20)
                        )
                    ),

                bonus:
                    String(
                        Math.max(
                            10,
                            Number(
                                employee.bonus
                                ??
                                0
                            )
                        )
                    ),
            });


            setFormError(
                ""
            );

            setDialogMode(
                "edit"
            );
        };


    const closeDialog =
        () => {

            if (
                saving
            ) {

                return;
            }


            setDialogMode(
                null
            );

            setSelected(
                null
            );

            setFormError(
                ""
            );
        };


    const updateForm =
        (
            key:
                keyof EmployeeFormState,
            value:
                string
        ) => {

            setForm(
                (
                    previous
                ) => ({
                    ...previous,
                    [key]:
                        value,
                })
            );
        };


    const validateForm =
        () => {

            if (
                !form.employee_code.trim()
            ) {

                return "Employee Code is required.";
            }


            if (
                !form.first_name.trim()
            ) {

                return "First Name is required.";
            }


            if (
                !form.mobile.trim()
            ) {

                return "Mobile is required.";
            }


            if (
                !form.department.trim()
            ) {

                return "Department is required.";
            }


            if (
                !form.designation.trim()
            ) {

                return "Designation is required.";
            }


            if (
                !form.employment_type.trim()
            ) {

                return "Employment Type is required.";
            }


            if (
                !form.joining_date
            ) {

                return "Joining Date is required.";
            }


            const salary =
                Number(
                    form.basic_salary
                    ||
                    0
                );


            if (
                !Number.isFinite(
                    salary
                )
                ||
                salary <
                    0
            ) {

                return "Basic Salary must be zero or greater.";
            }


            return "";
        };


    const buildPayload =
        (): EmployeeInput => {

            const firstName =
                form.first_name.trim();

            const lastName =
                form.last_name.trim();

            const fullName =
                [
                    firstName,
                    lastName,
                ]
                    .filter(
                        Boolean
                    )
                    .join(
                        " "
                    );


            return {

                employee_code:
                    form.employee_code.trim(),

                first_name:
                    firstName,

                last_name:
                    lastName
                    ||
                    null,

                full_name:
                    fullName,

                father_name:
                    form.father_name.trim()
                    ||
                    null,

                mother_name:
                    form.mother_name.trim()
                    ||
                    null,

                gender:
                    form.gender,

                marital_status:
                    form.marital_status,

                date_of_birth:
                    form.date_of_birth
                    ||
                    null,

                mobile:
                    form.mobile.trim(),

                email:
                    form.email.trim()
                    ||
                    null,

                nid:
                    form.nid.trim()
                    ||
                    null,

                emergency_contact_name:
                    form.emergency_contact_name.trim()
                    ||
                    null,

                emergency_contact_number:
                    form.emergency_contact_number.trim()
                    ||
                    null,

                document_name:
                    selected?.document_name
                    ||
                    null,

                document_path:
                    selected?.document_path
                    ||
                    null,

                department:
                    form.department.trim(),

                designation:
                    form.designation.trim(),

                employment_type:
                    form.employment_type.trim(),

                joining_date:
                    form.joining_date,

                resign_date:
                    null,

                basic_salary:
                    Number(
                        form.basic_salary
                        ||
                        0
                    ),

                overtime_rate:
                    Math.round(
                        (
                            Number(
                                form.basic_salary
                                ||
                                0
                            )
                            /
                            30
                            /
                            13
                            *
                            1.5
                        )
                        *
                        100
                    )
                    /
                    100,

                allowance:
                    Math.max(
                        0,
                        Number(form.allowance || 0)
                    ),

                bonus:
                    Math.max(
                        10,
                        Number(
                            form.bonus
                            ||
                            0
                        )
                    ),

                is_active:
                    true,

                created_by:
                    null,

                updated_by:
                    null,
            };
        };


    const saveEmployee =
        async () => {

            const validation =
                validateForm();


            if (
                validation
            ) {

                setFormError(
                    validation
                );

                return;
            }


            setSaving(
                true
            );

            setFormError(
                ""
            );


            try {

                const payload =
                    buildPayload();


                let savedEmployeeId:
                    number
                    |
                    null =
                        null;


                if (
                    dialogMode ===
                    "create"
                ) {

                    savedEmployeeId =
                        await EmployeeService.create(
                            payload
                        );

                }
                else if (
                    dialogMode ===
                        "edit"
                    &&
                    selected
                ) {

                    const editPayload = {
                        ...payload,

                        is_active:
                            isActive(
                                selected
                            ),

                        resign_date:
                            selected.resign_date,

                        updated_by:
                            null,
                    };


                    await EmployeeService.update(
                        selected.id,
                        editPayload
                    );


                    savedEmployeeId =
                        selected.id;
                }


                if (
                    savedEmployeeId
                    &&
                    documentFile
                ) {

                    await EmployeeService.uploadDocument(
                        savedEmployeeId,
                        documentFile
                    );
                }

                if (
                    savedEmployeeId
                    && photoFile
                ) {
                    await EmployeeService.uploadPhoto(
                        savedEmployeeId,
                        photoFile
                    );
                }


                closeDialog();

                await loadEmployees();

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setFormError(
                    cause instanceof Error
                        ? cause.message
                        : "Employee could not be saved."
                );

            }
            finally {

                setSaving(
                    false
                );
            }
        };


    /* ========================================================
       SPECTRA EMPLOYEE DEACTIVATE DIALOG V2
    ======================================================== */

    const [
        deactivateTarget,
        setDeactivateTarget,
    ] =
        useState<
            Employee
            |
            null
        >(
            null
        );


    const [
        deactivateBusy,
        setDeactivateBusy,
    ] =
        useState(
            false
        );


    const [
        deactivateError,
        setDeactivateError,
    ] =
        useState(
            ""
        );


    const openDeactivate =
        (
            employee:
                Employee
        ) => {

            setDeactivateTarget(
                employee
            );

            setDeactivateError(
                ""
            );

        };


    const closeDeactivate =
        () => {

            if (
                deactivateBusy
            ) {

                return;
            }


            setDeactivateTarget(
                null
            );

            setDeactivateError(
                ""
            );

        };


    const confirmDeactivate =
        async () => {

            if (
                !deactivateTarget
            ) {

                return;
            }


            setDeactivateBusy(
                true
            );

            setDeactivateError(
                ""
            );


            try {

                await EmployeeService.update(
                    deactivateTarget.id,
                    {
                        is_active:
                            false,

                        resign_date:
                            today(),

                        updated_by:
                            null,
                    }
                );


                setDeactivateTarget(
                    null
                );


                await loadEmployees();

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setDeactivateError(
                    cause instanceof Error
                        ? cause.message
                        : "Employee could not be deactivated."
                );

            }
            finally {

                setDeactivateBusy(
                    false
                );

            }

        };

    const loadPayrollData =
        async (
            employee:
                Employee,
            year:
                number,
            month:
                number
        ) => {

            setPayrollBusy(
                true
            );

            setPayrollError(
                ""
            );


            try {

                const [
                    preview,
                    history,
                    yearly,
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

                        EmployeeService.yearlyBonusSummary({
                            employee_id:
                                employee.id,

                            year,
                        }),
                    ]);


                setPayrollPreview(
                    preview
                );

                setPayrollHistory(
                    Array.isArray(
                        history
                    )
                        ? history
                        : []
                );

                setYearlyBonus(
                    yearly
                );


                const finalized =
                    (
                        Array.isArray(
                            history
                        )
                            ? history
                            : []
                    ).find(
                        (
                            row:
                                any
                        ) =>
                            Number(
                                row.payroll_year
                            ) ===
                                year
                            &&
                            Number(
                                row.payroll_month
                            ) ===
                                month
                    );


                setPayrollDeduction(
                    finalized
                        ? String(
                            finalized.manual_deduction ?? finalized.deduction ?? 0
                        )
                        : "0"
                );


                setPayrollNote(
                    finalized
                        ? String(
                            finalized.note
                            ??
                            ""
                        )
                        : ""
                );

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setPayrollError(
                    cause instanceof Error
                        ? cause.message
                        : "Payroll data could not be loaded."
                );

            }
            finally {

                setPayrollBusy(
                    false
                );

            }

        };



    /* ========================================================
       EMPLOYEE SALARY PAYMENT OPEN V1
    ======================================================== */

    const openSalaryPayment =
        (
            employee:
                Employee
        ) => {

            setSalaryPaymentEmployee(
                employee
            );


            setSalaryPaymentAmount(
                ""
            );


            setSalaryPaymentType(
                "ADVANCE"
            );


            setSalaryPaymentMethod(
                "Cash"
            );


            setSalaryPaymentNote(
                ""
            );


            setSalaryPaymentDate(
                new Date()
                    .toISOString()
                    .split("T")[0]
            );


            setSalaryPaymentError(
                ""
            );


            setSalaryPaymentOpen(
                true
            );

        };

    const openPayroll =
        (
            employee:
                Employee
        ) => {

            const now =
                new Date();


            const year =
                now.getFullYear();


            const month =
                now.getMonth()
                +
                1;


            setPayrollEmployee(
                employee
            );

            setPayrollYear(
                year
            );

            setPayrollMonth(
                month
            );

            setYearlyInstallment(
                ""
            );

            setYearlyInstallmentDate(
                today()
            );

            setYearlyInstallmentNote(
                ""
            );

            setPayrollOpen(
                true
            );


            void loadPayrollData(
                employee,
                year,
                month
            );

        };


    const closePayroll =
        () => {

            if (
                payrollBusy
            ) {

                return;
            }


            setPayrollOpen(
                false
            );

            setPayrollEmployee(
                null
            );

            setPayrollError(
                ""
            );

        };


    const refreshPayroll =
        () => {

            if (
                !payrollEmployee
            ) {

                return;
            }


            void loadPayrollData(
                payrollEmployee,
                payrollYear,
                payrollMonth
            );

        };


    const finalizePayroll =
        async () => {

            if (
                !payrollEmployee
            ) {

                return;
            }


            setPayrollBusy(
                true
            );

            setPayrollError(
                ""
            );


            try {

                await EmployeeService.payrollFinalize({
                    employee_id:
                        payrollEmployee.id,

                    year:
                        payrollYear,

                    month:
                        payrollMonth,

                    deduction:
                        Number(
                            payrollDeduction
                            ||
                            0
                        ),

                    note:
                        payrollNote.trim()
                        ||
                        null,

                    created_by:
                        null,
                });


                await loadPayrollData(
                    payrollEmployee,
                    payrollYear,
                    payrollMonth
                );

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setPayrollError(
                    cause instanceof Error
                        ? cause.message
                        : "Payroll could not be finalized."
                );

                setPayrollBusy(
                    false
                );

            }

        };


    const addYearlyBonusInstallment =
        async () => {

            if (
                !payrollEmployee
            ) {

                return;
            }


            const amount =
                Number(
                    yearlyInstallment
                );


            if (
                !Number.isFinite(
                    amount
                )
                ||
                amount <=
                    0
            ) {

                setPayrollError(
                    "Enter a valid Yearly Bonus installment amount."
                );

                return;
            }


            setPayrollBusy(
                true
            );

            setPayrollError(
                ""
            );


            try {

                await EmployeeService.yearlyBonusInstallment({
                    employee_id:
                        payrollEmployee.id,

                    year:
                        payrollYear,

                    amount,

                    payment_date:
                        yearlyInstallmentDate,

                    note:
                        yearlyInstallmentNote.trim()
                        ||
                        null,

                    created_by:
                        null,
                });


                setYearlyInstallment(
                    ""
                );

                setYearlyInstallmentNote(
                    ""
                );


                await loadPayrollData(
                    payrollEmployee,
                    payrollYear,
                    payrollMonth
                );

            }
            catch (
                cause
            ) {

                console.error(
                    cause
                );


                setPayrollError(
                    cause instanceof Error
                        ? cause.message
                        : "Yearly Bonus installment could not be saved."
                );

                setPayrollBusy(
                    false
                );

            }

        };


    const selectedPayrollSnapshot =
        useMemo(
            () =>
                payrollHistory.find(
                    (
                        row:
                            any
                    ) =>
                        Number(
                            row.payroll_year
                        ) ===
                            payrollYear
                        &&
                        Number(
                            row.payroll_month
                        ) ===
                            payrollMonth
                )
                ||
                null,
            [
                payrollHistory,
                payrollYear,
                payrollMonth,
            ]
        );


    const payrollNumbers =
        useMemo(
            () => {

                if (
                    selectedPayrollSnapshot
                ) {

                    return {

                        basic:
                            Number(
                                selectedPayrollSnapshot.basic_salary
                                ||
                                0
                            ),

                        overtimeRate:
                            Number(
                                selectedPayrollSnapshot.overtime_rate
                                ||
                                0
                            ),

                        overtimeHours:
                            Number(
                                selectedPayrollSnapshot.overtime_hours
                                ||
                                0
                            ),

                        overtimeAmount:
                            Number(
                                selectedPayrollSnapshot.overtime_amount
                                ||
                                0
                            ),

                        breakfastRate:
                            Number(
                                selectedPayrollSnapshot.breakfast_allowance_rate
                                ||
                                0
                            ),

                        dutyDays:
                            Number(
                                selectedPayrollSnapshot.duty_days
                                ||
                                0
                            ),

                        breakfastAmount:
                            Number(
                                selectedPayrollSnapshot.breakfast_allowance_amount
                                ||
                                0
                            ),

                        namazRate:
                            Number(
                                selectedPayrollSnapshot.namaz_bonus_rate
                                ||
                                0
                            ),

                        prayerCount:
                            Number(
                                selectedPayrollSnapshot.namaz_prayer_count
                                ||
                                0
                            ),

                        namazAmount:
                            Number(
                                selectedPayrollSnapshot.namaz_bonus_amount
                                ||
                                0
                            ),

                        gross:
                            Number(
                                selectedPayrollSnapshot.gross_salary
                                ||
                                0
                            ),

                        deduction:
                            Number(
                                selectedPayrollSnapshot.deduction
                                ||
                                0
                            ),

                        net:
                            Number(
                                selectedPayrollSnapshot.net_salary
                                ||
                                0
                            ),

                    };

                }


                const preview =
                    payrollPreview;


                const gross =
                    Number(
                        preview?.earnings?.gross_salary
                        ||
                        0
                    );


                const deduction =
                    Number(
                        payrollDeduction
                        ||
                        0
                    );


                return {

                    basic:
                        Number(
                            preview?.earnings?.basic_salary
                            ||
                            0
                        ),

                    overtimeRate:
                        Number(
                            preview?.rates?.overtime_rate_per_hour
                            ||
                            0
                        ),

                    overtimeHours:
                        Number(
                            preview?.attendance?.overtime_hours
                            ||
                            0
                        ),

                    overtimeAmount:
                        Number(
                            preview?.earnings?.overtime_amount
                            ||
                            0
                        ),

                    breakfastRate:
                        Number(
                            preview?.rates?.breakfast_allowance_per_duty_day
                            ||
                            0
                        ),

                    dutyDays:
                        Number(
                            preview?.attendance?.duty_days
                            ||
                            0
                        ),

                    breakfastAmount:
                        Number(
                            preview?.earnings?.breakfast_allowance_amount
                            ||
                            0
                        ),

                    namazRate:
                        Number(
                            preview?.rates?.namaz_bonus_per_waqt
                            ||
                            0
                        ),

                    prayerCount:
                        Number(
                            preview?.namaz?.prayer_count
                            ||
                            0
                        ),

                    namazAmount:
                        Number(
                            preview?.earnings?.namaz_bonus_amount
                            ||
                            0
                        ),

                    gross,

                    deduction,

                    net:
                        Math.max(
                            0,
                            gross
                            -
                            deduction
                        ),

                };

            },
            [
                selectedPayrollSnapshot,
                payrollPreview,
                payrollDeduction,
            ]
        );


    const kpis = [
        {
            label:
                "Total Employees",

            value:
                String(
                    employees.length
                ),

            icon:
                <GroupsOutlined
                    sx={{
                        fontSize:
                            25,
                    }}
                />,

            color:
                "#A78BFA",
        },

        {
            label:
                "Active Employees",

            value:
                String(
                    activeEmployees.length
                ),

            icon:
                <BadgeOutlined
                    sx={{
                        fontSize:
                            25,
                    }}
                />,

            color:
                "#34D399",
        },

        {
            label:
                "Departments",

            value:
                String(
                    departmentCount
                ),

            icon:
                <BusinessOutlined
                    sx={{
                        fontSize:
                            25,
                    }}
                />,

            color:
                "#60A5FA",
        },

        {
            label:
                "Active Basic Salary",

            value:
                (<TakaText text={`৳ ${formatMoney(activeSalary)}`} />),

            icon:
                <AccountBalanceWalletOutlined
                    sx={{
                        fontSize:
                            25,
                    }}
                />,

            color:
                "#F97316",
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
                    p: {
                        xs:
                            2,
                        md:
                            3,
                    },

                    minHeight:
                        "100%",

                    background:
                        "#07111f",
                }}
            >

                <Box
                    sx={{
                        display:
                            "flex",

                        alignItems: {
                            xs:
                                "flex-start",
                            md:
                                "center",
                        },

                        justifyContent:
                            "space-between",

                        flexDirection: {
                            xs:
                                "column",
                            md:
                                "row",
                        },

                        gap:
                            2,

                        mb:
                            2.4,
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
                                    800,

                                letterSpacing:
                                    1.7,

                                mb:
                                    0.55,
                            }}
                        >
                            HUMAN RESOURCES
                        </Typography>

                        <Typography
                            variant="h4"
                            sx={{
                                color:
                                    "#F8FAFC",

                                fontWeight:
                                    850,

                                letterSpacing:
                                    -0.6,
                            }}
                        >
                            Employees
                        </Typography>

                        <Typography
                            sx={{
                                color:
                                    "#8391A2",

                                mt:
                                    0.55,

                                fontSize:
                                    13.5,
                            }}
                        >
                            Manage employee profiles, employment details and salary information.
                        </Typography>

                    </Box>


                    <Box
                        sx={{
                            display:
                                "flex",

                            gap:
                                1,
                        }}
                    >

                        <Tooltip
                            title="Refresh Employees"
                        >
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
                                        void loadEmployees()
                                }
                                sx={{
                                    height:
                                        38,

                                    minWidth:
                                        105,

                                    px:
                                        1.55,

                                    color:
                                        "#38BDF8",

                                    borderColor:
                                        "rgba(56,189,248,0.58)",

                                    borderRadius:
                                        2,

                                    background:
                                        "rgba(56,189,248,0.07)",

                                    textTransform:
                                        "none",

                                    fontWeight:
                                        800,

                                    fontSize:
                                        12.5,

                                    boxShadow:
                                        "0 0 0 1px rgba(56,189,248,0.04) inset",

                                    "& .MuiButton-startIcon": {
                                        color:
                                            "#38BDF8",
                                    },

                                    "&:hover": {
                                        color:
                                            "#7DD3FC",

                                        borderColor:
                                            "#38BDF8",

                                        background:
                                            "rgba(56,189,248,0.14)",

                                        boxShadow:
                                            "0 0 14px rgba(56,189,248,0.12)",
                                    },

                                    "&:hover .MuiButton-startIcon": {
                                        color:
                                            "#7DD3FC",
                                    },
                                }}
                            >
                                Refresh
                            </Button>
                        </Tooltip>


                        <Button
                            variant="contained"
                            startIcon={
                                <AddOutlined />
                            }
                            onClick={
                                openCreate
                            }
                            sx={{
                                textTransform:
                                    "none",

                                fontWeight:
                                    800,

                                borderRadius:
                                    2,

                                px:
                                    2,

                                background:
                                    "#F97316",

                                "&:hover": {
                                    background:
                                        "#EA580C",
                                },
                            }}
                        >
                            Add Employee
                        </Button>

                    </Box>

                </Box>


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
                                "repeat(4, minmax(0,1fr))",
                        },

                        gap:
                            1.5,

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
                                        `spectra-payment-kpi spectra-employee-payment-kpi ${
                                            item.label === "Total Employees"
                                                ? "spectra-employee-kpi-total"
                                                : item.label === "Active Employees"
                                                    ? "spectra-employee-kpi-active"
                                                    : item.label === "Departments"
                                                        ? "spectra-employee-kpi-departments"
                                                        : "spectra-employee-kpi-salary"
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

                                    </Box>

                                </Paper>
                            )
                        )
                    }

                </Box>


                <Paper
                    elevation={0}
                    sx={{
                        border:
                            "1px solid rgba(148,163,184,0.14)",

                        borderRadius:
                            2.5,

                        overflow:
                            "hidden",

                        background:
                            "rgba(9,19,33,0.96)",
                    }}
                >

                    <Box
                        sx={{
                            p:
                                1.6,

                            display:
                                "flex",

                            alignItems:
                                "center",

                            justifyContent:
                                "space-between",

                            gap:
                                1.2,

                            flexWrap:
                                "wrap",

                            borderBottom:
                                "1px solid rgba(148,163,184,0.12)",
                        }}
                    >

                        <Box>

                            <Typography
                                sx={{
                                    color:
                                        "#F8FAFC",

                                    fontSize:
                                        16,

                                    fontWeight:
                                        800,
                                }}
                            >
                                Employee Register
                            </Typography>

                            <Typography
                                sx={{
                                    color:
                                        "#718096",

                                    fontSize:
                                        12,

                                    mt:
                                        0.25,
                                }}
                            >
                                {filteredEmployees.length} record{filteredEmployees.length === 1 ? "" : "s"}
                            </Typography>

                        </Box>


                        <Box
                            sx={{
                                display:
                                    "flex",

                                gap:
                                    1,

                                flexWrap:
                                    "wrap",
                            }}
                        >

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
                                    startAdornment:
                                        (
                                            <InputAdornment
                                                position="start"
                                            >
                                                <SearchOutlined
                                                    sx={{
                                                        fontSize:
                                                            18,

                                                        color:
                                                            "#64748B",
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
                                            260,
                                    },
                                }}
                            />


                            <TextField
                                select
                                size="small"
                                value={
                                    statusFilter
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setStatusFilter(
                                            event.target.value
                                        )
                                }
                                sx={{
                                    ...fieldSx,

                                    minWidth:
                                        130,
                                }}
                            >
                                <MenuItem value="All">
                                    All Status
                                </MenuItem>

                                <MenuItem value="Active">
                                    Active
                                </MenuItem>

                                <MenuItem value="Inactive">
                                    Inactive
                                </MenuItem>
                            </TextField>

                        </Box>

                    </Box>


                    {
                        error
                        ? (
                            <Alert
                                severity="error"
                                sx={{
                                    m:
                                        1.5,
                                }}
                            >
                                {error}
                            </Alert>
                        )
                        : null
                    }


                    {
                        loading
                        ? (
                            <Box
                                sx={{
                                    height:
                                        280,

                                    display:
                                        "grid",

                                    placeItems:
                                        "center",
                                }}
                            >
                                <CircularProgress
                                    size={30}
                                />
                            </Box>
                        )
                        : (
                            <TableContainer>

                                <Table
                                    size="small"
                                    sx={{
                                        minWidth:
                                            1050,
                                    }}
                                >

                                    <TableHead>

                                        <TableRow
                                            sx={{
                                                background:
                                                    "rgba(15,23,42,0.72)",
                                            }}
                                        >

                                            <TableCell>
                                                Employee
                                            </TableCell>

                                            <TableCell>
                                                Contact
                                            </TableCell>

                                            <TableCell>
                                                Department
                                            </TableCell>

                                            <TableCell>
                                                Designation
                                            </TableCell>

                                            <TableCell>
                                                Type
                                            </TableCell>

                                            <TableCell>
                                                Joined
                                            </TableCell>

                                            <TableCell align="right">
                                                Basic Salary
                                            </TableCell>

                                            <TableCell align="right">
                                                Advance
                                            </TableCell>

                                            <TableCell align="center">
                                                Status
                                            </TableCell>

                                            <TableCell align="right">
                                                Action
                                            </TableCell>

                                        </TableRow>

                                    </TableHead>


                                    <TableBody>

                                        {
                                            filteredEmployees.length ===
                                                0
                                            ? (
                                                <TableRow>

                                                    <TableCell
                                                        colSpan={9}
                                                        align="center"
                                                        sx={{
                                                            py:
                                                                7,

                                                            color:
                                                                "#718096",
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

                                                    const active =
                                                        isActive(
                                                            employee
                                                        );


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

                                                                        fontWeight:
                                                                            750,

                                                                        fontSize:
                                                                            13,
                                                                    }}
                                                                >
                                                                    {employee.full_name}
                                                                </Typography>

                                                                <Typography
                                                                    sx={{
                                                                        color:
                                                                            "#F97316",

                                                                        fontSize:
                                                                            11.5,

                                                                        mt:
                                                                            0.3,

                                                                        fontWeight:
                                                                            700,
                                                                    }}
                                                                >
                                                                    {employee.employee_code}
                                                                </Typography>

                                                            </TableCell>


                                                            <TableCell>

                                                                <Typography
                                                                    sx={{
                                                                        color:
                                                                            "#CBD5E1",

                                                                        fontSize:
                                                                            12.5,
                                                                    }}
                                                                >
                                                                    {employee.mobile}
                                                                </Typography>

                                                                <Typography
                                                                    sx={{
                                                                        color:
                                                                            "#718096",

                                                                        fontSize:
                                                                            11.5,
                                                                    }}
                                                                >
                                                                    {employee.email || "N/A"}
                                                                </Typography>

                                                            </TableCell>


                                                            <TableCell>
                                                                {employee.department}
                                                            </TableCell>

                                                            <TableCell>
                                                                {employee.designation}
                                                            </TableCell>

                                                            <TableCell>
                                                                {employee.employment_type}
                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    String(
                                                                        employee.joining_date
                                                                        ||
                                                                        ""
                                                                    ).slice(
                                                                        0,
                                                                        10
                                                                    )
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                align="right"
                                                                sx={{
                                                                    fontWeight:
                                                                        750,

                                                                    color:
                                                                        "#E2E8F0",
                                                                }}
                                                            >
                                                                {"৳"}{" "}
                                                                {
                                                                    formatMoney(
                                                                        employee.basic_salary
                                                                    )
                                                                }
                                                            </TableCell>



                                                            <TableCell
                                                                align="right"
                                                            >
                                                                {"৳"}{" "}
                                                                {
                                                                    formatMoney(
                                                                        Number(employee.advance_balance ?? 0)
                                                                    )
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                align="center"
                                                            >

                                                                <Chip
                                                                    size="small"
                                                                    label={
                                                                        active
                                                                            ? "Active"
                                                                            : "Inactive"
                                                                    }
                                                                    sx={{
                                                                        minWidth:
                                                                            72,

                                                                        fontWeight:
                                                                            750,

                                                                        color:
                                                                            active
                                                                                ? "#34D399"
                                                                                : "#F87171",

                                                                        border:
                                                                            active
                                                                                ? "1px solid rgba(52,211,153,0.32)"
                                                                                : "1px solid rgba(248,113,113,0.32)",

                                                                        background:
                                                                            active
                                                                                ? "rgba(52,211,153,0.08)"
                                                                                : "rgba(248,113,113,0.08)",
                                                                    }}
                                                                />

                                                            </TableCell>


                                                            <TableCell
                                                                align="right"
                                                            >

                                                                <Box
                                                                    sx={{
                                                                        display:
                                                                            "flex",

                                                                        alignItems:
                                                                            "center",

                                                                        justifyContent:
                                                                            "flex-end",

                                                                        gap:
                                                                            0.7,
                                                                    }}
                                                                >

                                                                    <Tooltip title="View Employee">

                                                                        <IconButton
                                                                            size="small"
                                                                            onClick={
                                                                                () =>
                                                                                    openView(
                                                                                        employee
                                                                                    )
                                                                            }
                                                                            sx={{
                                                                                color:
                                                                                    "#F97316",

                                                                                border:
                                                                                    "1px solid rgba(249,115,22,0.52)",

                                                                                "&:hover": {
                                                                                    color:
                                                                                        "#FB923C",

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


                                                                    <Tooltip title="Edit Employee">

                                                                        <IconButton
                                                                            size="small"
                                                                            onClick={
                                                                                () =>
                                                                                    openEdit(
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
                                                                            <EditOutlined
                                                                                sx={{
                                                                                    fontSize:
                                                                                        18,
                                                                                }}
                                                                            />
                                                                        </IconButton>

                                                                    </Tooltip>



                                                                    <Tooltip title="Pay Salary / Advance">

                                                                        <IconButton
                                                                            size="small"
                                                                            onClick={
                                                                                () =>
                                                                                    openSalaryPayment(
                                                                                        employee
                                                                                    )
                                                                            }
                                                                            sx={{
                                                                                color:
                                                                                    "#F97316",

                                                                                border:
                                                                                    "1px solid rgba(249,115,22,0.55)",

                                                                                background:
                                                                                    "rgba(249,115,22,0.05)",

                                                                                "&:hover": {
                                                                                    borderColor:
                                                                                        "#F97316",

                                                                                    background:
                                                                                        "rgba(249,115,22,0.12)",
                                                                                },
                                                                            }}
                                                                        >

                                                                            <PaymentsOutlined
                                                                                sx={{
                                                                                    fontSize:
                                                                                        18,
                                                                                }}
                                                                            />

                                                                        </IconButton>

                                                                    </Tooltip>

                                                                    <Tooltip title="Payroll & Yearly Bonus">

                                                                        <IconButton
                                                                            size="small"
                                                                            onClick={
                                                                                () =>
                                                                                    openPayroll(
                                                                                        employee
                                                                                    )
                                                                            }
                                                                            sx={{
                                                                                color:
                                                                                    "#34D399",

                                                                                border:
                                                                                    "1px solid rgba(52,211,153,0.55)",

                                                                                background:
                                                                                    "rgba(52,211,153,0.05)",

                                                                                "&:hover": {
                                                                                    color:
                                                                                        "#6EE7B7",

                                                                                    borderColor:
                                                                                        "#34D399",

                                                                                    background:
                                                                                        "rgba(52,211,153,0.11)",
                                                                                },
                                                                            }}
                                                                        >
                                                                            <AccountBalanceWalletOutlined
                                                                                sx={{
                                                                                    fontSize:
                                                                                        18,
                                                                                }}
                                                                            />
                                                                        </IconButton>

                                                                    </Tooltip>


                                                                    {
                                                                        active
                                                                        ? (
                                                                            <Tooltip title="Deactivate Employee">

                                                                                <IconButton
                                                                                    size="small"
                                                                                    onClick={
                                                                                        () =>
                                                                                            openDeactivate(
                                                                                                employee
                                                                                            )
                                                                                    }
                                                                                    sx={{
                                                                                        color:
                                                                                            "#F87171",

                                                                                        border:
                                                                                            "1px solid rgba(248,113,113,0.52)",

                                                                                        "&:hover": {
                                                                                            borderColor:
                                                                                                "#F87171",

                                                                                            background:
                                                                                                "rgba(248,113,113,0.09)",
                                                                                        },
                                                                                    }}
                                                                                >
                                                                                    <PersonOffOutlined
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
                        )
                    }

                </Paper>


                <Dialog
                    open={
                        dialogMode !==
                        null
                    }
                    onClose={
                        closeDialog
                    }
                    fullWidth
                    maxWidth={
                        dialogMode ===
                        "view"
                            ? "md"
                            : "lg"
                    }
                    PaperProps={{
                        sx: {
                            borderRadius:
                                3,

                            border:
                                "1px solid rgba(148,163,184,0.18)",

                            background:
                                "#0A1524",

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

                            borderBottom:
                                "1px solid rgba(148,163,184,0.12)",
                        }}
                    >

                        <Box>

                            <Typography
                                sx={{
                                    fontWeight:
                                        850,

                                    color:
                                        "#F8FAFC",

                                    fontSize:
                                        18,
                                }}
                            >
                                {
                                    dialogMode ===
                                        "create"
                                        ? "Add Employee"
                                        : dialogMode ===
                                            "edit"
                                            ? "Edit Employee"
                                            : "Employee Details"
                                }
                            </Typography>

                            {
                                dialogMode ===
                                    "view"
                                &&
                                selected
                                ? (
                                    <Typography
                                        sx={{
                                            color:
                                                "#F97316",

                                            fontSize:
                                                12,

                                            mt:
                                                0.2,

                                            fontWeight:
                                                700,
                                        }}
                                    >
                                        {selected.employee_code}
                                    </Typography>
                                )
                                : null
                            }

                        </Box>


                        <IconButton
                            onClick={
                                closeDialog
                            }
                            size="small"
                        >
                            <CloseOutlined />
                        </IconButton>

                    </DialogTitle>


                    <DialogContent
                        sx={{
                            pt:
                                "20px !important",
                        }}
                    >

                        <PersonPhotoField
                            label="Employee Photo"
                            file={photoFile}
                            existingUrl={photoPreview}
                            disabled={dialogMode === "view" || saving}
                            onSelect={setPhotoFile}
                        />

                        {
                            dialogMode ===
                                "view"
                            &&
                            selected
                            ? (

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
                                            1.2,
                                    }}
                                >

                                    {
                                        [
                                            [
                                                "Full Name",
                                                selected.full_name,
                                            ],

                                            [
                                                "Employee Code",
                                                selected.employee_code,
                                            ],

                                            [
                                                "Mobile",
                                                selected.mobile,
                                            ],

                                            [
                                                "Email",
                                                selected.email || "N/A",
                                            ],

                                            [
                                                "NID",
                                                selected.full_name,
                                            ],

                                            [
                                                "Emergency Contact Name",
                                                selected.employee_code,
                                            ],

                                            [
                                                "Emergency Contact Number",
                                                selected.mobile,
                                            ],

                                            [
                                                "Document",
                                                selected.email || "N/A",
                                            ],

                                            [
                                                "Gender",
                                                selected.gender,
                                            ],

                                            [
                                                "Marital Status",
                                                selected.marital_status,
                                            ],

                                            [
                                                "Date of Birth",
                                                selected.date_of_birth
                                                    ? String(
                                                        selected.date_of_birth
                                                    ).slice(
                                                        0,
                                                        10
                                                    )
                                                    : "N/A",
                                            ],

                                            [
                                                "Father",
                                                selected.father_name || "N/A",
                                            ],

                                            [
                                                "Mother",
                                                selected.mother_name || "N/A",
                                            ],

                                            [
                                                "Department",
                                                selected.department,
                                            ],

                                            [
                                                "Designation",
                                                selected.designation,
                                            ],

                                            [
                                                "Employment Type",
                                                selected.employment_type,
                                            ],

                                            [
                                                "Joining Date",
                                                String(
                                                    selected.joining_date || ""
                                                ).slice(
                                                    0,
                                                    10
                                                ),
                                            ],

                                            [
                                                "Basic Salary",
                                                `৳ ${formatMoney(selected.basic_salary)}`,
                                            ],

                                            [
                                                "Automatic OT Rate / Hour",
                                                `${formatMoney(
                                                    Number(selected.basic_salary || 0) / 30 / 13 * 1.5
                                                )} (1.5x)`,
                                            ],

                                            [
                                                "Breakfast Allowance / Duty Day",
                                                `৳ ${formatMoney(
                                                    selected.allowance ?? 20
                                                )}`,
                                            ],

                                            [
                                                "Namaz Bonus / Waqt",
                                                `৳ ${formatMoney(
                                                    Math.max(
                                                        10,
                                                        Number(selected.bonus || 0)
                                                    )
                                                )}`,
                                            ],

                                            [
                                                "Yearly Bonus",
                                                `৳ ${formatMoney(selected.basic_salary)}`,
                                            ],

                                            [
                                                "Status",
                                                isActive(
                                                    selected
                                                )
                                                    ? "Active"
                                                    : "Inactive",
                                            ],
                                        ].map(
                                            (
                                                [
                                                    label,
                                                    value,
                                                ]
                                            ) => (

                                                <Paper
                                                    key={
                                                        label
                                                    }
                                                    elevation={0}
                                                    sx={{
                                                        p:
                                                            1.5,

                                                        border:
                                                            "1px solid rgba(148,163,184,0.14)",

                                                        background:
                                                            "rgba(15,23,42,0.58)",

                                                        borderRadius:
                                                            2,
                                                    }}
                                                >

                                                    <Typography
                                                        sx={{
                                                            color:
                                                                "#718096",

                                                            fontSize:
                                                                11,

                                                            fontWeight:
                                                                700,

                                                            mb:
                                                                0.5,
                                                        }}
                                                    >
                                                        {label}
                                                    </Typography>

                                                    <Typography
                                                        sx={{
                                                            color:
                                                                "#E2E8F0",

                                                            fontSize:
                                                                13.5,

                                                            fontWeight:
                                                                720,
                                                        }}
                                                    >
                                                        {value}
                                                    </Typography>

                                                </Paper>
                                            )
                                        )
                                    }

                                </Box>

                            )
                            : (

                                <Box>

                                    {
                                        formError
                                        ? (
                                            <Alert
                                                severity="error"
                                                sx={{
                                                    mb:
                                                        2,
                                                }}
                                            >
                                                {formError}
                                            </Alert>
                                        )
                                        : null
                                    }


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

                                            mb:
                                                1.1,
                                        }}
                                    >
                                        PERSONAL INFORMATION
                                    </Typography>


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
                                                1.2,

                                            mb:
                                                2.4,
                                        }}
                                    >

                                        <TextField
                                            label="Employee Code"
                                            value={
                                                form.employee_code
                                            }
                                            size="small"
                                            InputProps={{
                                                readOnly:
                                                    true,
                                            }}
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="First Name"
                                            value={
                                                form.first_name
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "first_name",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            required
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="Last Name"
                                            value={
                                                form.last_name
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "last_name",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="Father's Name"
                                            value={
                                                form.father_name
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "father_name",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="Mother's Name"
                                            value={
                                                form.mother_name
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "mother_name",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            select
                                            label="Gender"
                                            value={
                                                form.gender
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "gender",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            sx={
                                                fieldSx
                                            }
                                        >
                                            <MenuItem value="Male">
                                                Male
                                            </MenuItem>

                                            <MenuItem value="Female">
                                                Female
                                            </MenuItem>

                                            <MenuItem value="Other">
                                                Other
                                            </MenuItem>
                                        </TextField>


                                        <TextField
                                            select
                                            label="Marital Status"
                                            value={
                                                form.marital_status
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "marital_status",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            sx={
                                                fieldSx
                                            }
                                        >
                                            <MenuItem value="Single">
                                                Single
                                            </MenuItem>

                                            <MenuItem value="Married">
                                                Married
                                            </MenuItem>

                                            <MenuItem value="Divorced">
                                                Divorced
                                            </MenuItem>

                                            <MenuItem value="Widowed">
                                                Widowed
                                            </MenuItem>
                                        </TextField>


                                        <TextField
                                            label="Date of Birth"
                                            type="date"
                                            value={
                                                form.date_of_birth
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "date_of_birth",
                                                        event.target.value
                                                    )
                                            }
                                            inputProps={{
                                                max:
                                                    today(),
                                            }}
                                            InputLabelProps={{
                                                shrink:
                                                    true,
                                            }}
                                            size="small"
                                            helperText="Used by Spectra Nova for birthday wishes"
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="Mobile"
                                            value={
                                                form.mobile
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "mobile",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            required
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="Email"
                                            value={
                                                form.email
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "email",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="NID"
                                            value={
                                                form.nid
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "nid",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            sx={
                                                fieldSx
                                            }
                                        />

                                    </Box>


                                    {/* SPECTRA EMPLOYEE EMERGENCY DOCUMENT UI V1 */}

                                    <Typography
                                        sx={{
                                            color:
                                                "#FBBF24",

                                            fontSize:
                                                11,

                                            fontWeight:
                                                850,

                                            letterSpacing:
                                                1.2,

                                            mb:
                                                1.1,
                                        }}
                                    >
                                        EMERGENCY CONTACT & DOCUMENT
                                    </Typography>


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
                                                1.2,

                                            mb:
                                                2.4,
                                        }}
                                    >

                                        <TextField
                                            label="Emergency Contact Name"
                                            value={
                                                form.emergency_contact_name
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "emergency_contact_name",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="Emergency Contact Number"
                                            value={
                                                form.emergency_contact_number
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "emergency_contact_number",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <Box
                                            sx={{
                                                minWidth:
                                                    0,
                                            }}
                                        >

                                            <Button
                                                component="label"
                                                variant="outlined"
                                                fullWidth
                                                startIcon={
                                                    <CloudUploadOutlined />
                                                }
                                                sx={{
                                                    height:
                                                        40,

                                                    justifyContent:
                                                        "flex-start",

                                                    textTransform:
                                                        "none",

                                                    fontWeight:
                                                        750,

                                                    color:
                                                        "#F97316",

                                                    borderColor:
                                                        "rgba(249,115,22,0.55)",

                                                    "&:hover": {
                                                        borderColor:
                                                            "#F97316",

                                                        background:
                                                            "rgba(249,115,22,0.08)",
                                                    },
                                                }}
                                            >
                                                Upload Document

                                                <input
                                                    hidden
                                                    type="file"
                                                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx"
                                                    onChange={
                                                        (
                                                            event
                                                        ) => {

                                                            const file =
                                                                event.target.files?.[0]
                                                                ||
                                                                null;


                                                            setDocumentFile(
                                                                file
                                                            );
                                                        }
                                                    }
                                                />

                                            </Button>


                                            <Typography
                                                title={
                                                    documentFile?.name
                                                    ||
                                                    selected?.document_name
                                                    ||
                                                    ""
                                                }
                                                sx={{
                                                    color:
                                                        documentFile
                                                            ? "#34D399"
                                                            : "#718096",

                                                    fontSize:
                                                        11,

                                                    mt:
                                                        0.55,

                                                    overflow:
                                                        "hidden",

                                                    textOverflow:
                                                        "ellipsis",

                                                    whiteSpace:
                                                        "nowrap",
                                                }}
                                            >
                                                {
                                                    documentFile?.name
                                                    ||
                                                    selected?.document_name
                                                    ||
                                                    "No document selected"
                                                }
                                            </Typography>

                                        </Box>

                                    </Box>


                                    <Typography
                                        sx={{
                                            color:
                                                "#60A5FA",

                                            fontSize:
                                                11,

                                            fontWeight:
                                                850,

                                            letterSpacing:
                                                1.2,

                                            mb:
                                                1.1,
                                        }}
                                    >
                                        EMPLOYMENT INFORMATION
                                    </Typography>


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
                                                1.2,

                                            mb:
                                                2.4,
                                        }}
                                    >

                                        <TextField
                                            label="Department"
                                            value={
                                                form.department
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "department",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            required
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="Designation"
                                            value={
                                                form.designation
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "designation",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            required
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            select
                                            label="Employment Type"
                                            value={
                                                form.employment_type
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "employment_type",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            sx={
                                                fieldSx
                                            }
                                        >
                                            <MenuItem value="Full Time">
                                                Full Time
                                            </MenuItem>

                                            <MenuItem value="Part Time">
                                                Part Time
                                            </MenuItem>

                                            <MenuItem value="Contract">
                                                Contract
                                            </MenuItem>

                                            <MenuItem value="Intern">
                                                Intern
                                            </MenuItem>

                                            <MenuItem value="Temporary">
                                                Temporary
                                            </MenuItem>
                                        </TextField>


                                        <TextField
                                            label="Joining Date"
                                            type="date"
                                            value={
                                                form.joining_date
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "joining_date",
                                                        event.target.value
                                                    )
                                            }
                                            InputLabelProps={{
                                                shrink:
                                                    true,
                                            }}
                                            size="small"
                                            required
                                            sx={
                                                fieldSx
                                            }
                                        />

                                    </Box>


                                    <Typography
                                        sx={{
                                            color:
                                                "#34D399",

                                            fontSize:
                                                11,

                                            fontWeight:
                                                850,

                                            letterSpacing:
                                                1.2,

                                            mb:
                                                1.1,
                                        }}
                                    >
                                        SALARY INFORMATION
                                    </Typography>


                                    <Box
                                        sx={{
                                            display:
                                                "grid",

                                            gridTemplateColumns: {
                                                xs:
                                                    "1fr",
                                                md:
                                                    "repeat(5, minmax(0,1fr))",
                                            },

                                            gap:
                                                1.2,
                                        }}
                                    >

                                        <TextField
                                            label="Basic Salary"
                                            type="number"
                                            value={
                                                form.basic_salary
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "basic_salary",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            inputProps={{
                                                min:
                                                    0,
                                            }}
                                            sx={
                                                fieldSx
                                            }
                                        />



                                        <TextField
                                            label="Advance Balance"
                                            type="number"
                                            value={
                                                form.advance_balance
                                            }
                                            onChange={
                                                (event) =>
                                                    updateForm(
                                                        "advance_balance",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            inputProps={{
                                                min:
                                                    0,
                                            }}
                                            helperText="Employee outstanding advance"
                                            sx={
                                                fieldSx
                                            }
                                        />

                                        {/* SPECTRA_AUTO_OT_RATE_FIELD_START */}
                                        <TextField
                                            label="Automatic OT Rate / Hour"
                                            type="text"
                                            value={
                                                form.basic_salary === ""
                                                    ? ""
                                                    : (
                                                        Number(
                                                            form.basic_salary
                                                            ||
                                                            0
                                                        )
                                                        /
                                                        30
                                                        /
                                                        13
                                                        *
                                                        1.5
                                                    ).toFixed(
                                                        2
                                                    )
                                            }
                                            size="small"
                                            InputProps={{
                                                readOnly:
                                                    true,
                                            }}
                                            helperText={`Basic Salary: ৳ ${formatMoney(form.basic_salary)}`}
                                            sx={
                                                fieldSx
                                            }
                                        />
                                        {/* SPECTRA_AUTO_OT_RATE_FIELD_END */}


                                        <TextField
                                            label="Breakfast Allowance / Duty Day"
                                            type="number"
                                            value={
                                                form.allowance
                                            }
                                            onChange={
                                                event =>
                                                    updateForm(
                                                        "allowance",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            inputProps={{
                                                min: 0,
                                                step: 0.01,
                                            }}
                                            helperText="Editable rate; paid only for eligible duty days"
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="Namaz Bonus / Waqt"
                                            type="number"
                                            value={
                                                form.bonus
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    updateForm(
                                                        "bonus",
                                                        event.target.value
                                                    )
                                            }
                                            size="small"
                                            inputProps={{
                                                min:
                                                    10,
                                            }}
                                            helperText="Minimum ৳ 10; raise before Ramadan payroll finalization if approved"
                                            sx={
                                                fieldSx
                                            }
                                        />

                                        {/* SPECTRA EMPLOYEE SALARY RULES UI V1 */}

                                        <TextField
                                            label="Yearly Bonus"
                                            value={
                                                form.basic_salary
                                                    ? `৳ ${formatMoney(
                                                        form.basic_salary
                                                    )}`
                                                    : ""
                                            }
                                            size="small"
                                            InputProps={{
                                                readOnly:
                                                    true,
                                            }}
                                            helperText="Auto = Basic Salary"
                                            sx={
                                                fieldSx
                                            }
                                        />

                                    </Box>

                                </Box>
                            )
                        }

                    </DialogContent>


                    <DialogActions
                        sx={{
                            px:
                                3,

                            py:
                                2,

                            borderTop:
                                "1px solid rgba(148,163,184,0.12)",
                        }}
                    >

                        {
                            dialogMode ===
                                "view"
                            ? (
                                <Button
                                    onClick={
                                        closeDialog
                                    }
                                    sx={{
                                        color:
                                            "#CBD5E1",

                                        textTransform:
                                            "none",
                                    }}
                                >
                                    Close
                                </Button>
                            )
                            : (
                                <>

                                    <Button
                                        onClick={
                                            closeDialog
                                        }
                                        disabled={
                                            saving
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
                                        onClick={
                                            () =>
                                                void saveEmployee()
                                        }
                                        disabled={
                                            saving
                                        }
                                        sx={{
                                            minWidth:
                                                120,

                                            textTransform:
                                                "none",

                                            fontWeight:
                                                800,

                                            background:
                                                "#F97316",

                                            "&:hover": {
                                                background:
                                                    "#EA580C",
                                            },
                                        }}
                                    >

                                        {
                                            saving
                                            ? (
                                                <CircularProgress
                                                    size={20}
                                                    color="inherit"
                                                />
                                            )
                                            : dialogMode ===
                                                "create"
                                                ? "Add Employee"
                                                : "Save Changes"
                                        }

                                    </Button>

                                </>
                            )
                        }

                    </DialogActions>

                </Dialog>


                {/* ====================================================
                    SPECTRA EMPLOYEE DEACTIVATE CONFIRMATION V2
                ==================================================== */}

                <Dialog
                    open={
                        Boolean(
                            deactivateTarget
                        )
                    }
                    onClose={
                        closeDeactivate
                    }
                    fullWidth
                    maxWidth="xs"
                    PaperProps={{
                        sx: {
                            overflow:
                                "hidden",

                            borderRadius:
                                3,

                            border:
                                "1px solid rgba(248,113,113,0.30)",

                            background:
                                "linear-gradient(145deg, #101B2A 0%, #09131F 100%)",

                            backgroundImage:
                                "none",

                            boxShadow:
                                "0 28px 90px rgba(0,0,0,0.62)",
                        },
                    }}
                >

                    {/* Top red/orange accent */}

                    <Box
                        sx={{
                            height:
                                3,

                            background:
                                "linear-gradient(90deg, #EF4444 0%, #F97316 100%)",
                        }}
                    />


                    <DialogContent
                        sx={{
                            px:
                                3,

                            pt:
                                "27px !important",

                            pb:
                                2,
                        }}
                    >

                        {/* Warning icon */}

                        <Box
                            sx={{
                                width:
                                    58,

                                height:
                                    58,

                                display:
                                    "grid",

                                placeItems:
                                    "center",

                                borderRadius:
                                    "50%",

                                color:
                                    "#F87171",

                                border:
                                    "1px solid rgba(248,113,113,0.42)",

                                background:
                                    "rgba(239,68,68,0.09)",

                                boxShadow:
                                    "0 0 28px rgba(239,68,68,0.10)",

                                mb:
                                    2,
                            }}
                        >

                            <PersonOffOutlined
                                sx={{
                                    fontSize:
                                        29,
                                }}
                            />

                        </Box>


                        <Typography
                            sx={{
                                color:
                                    "#F8FAFC",

                                fontSize:
                                    21,

                                fontWeight:
                                    850,

                                letterSpacing:
                                    -0.35,
                            }}
                        >
                            Deactivate Employee?
                        </Typography>


                        <Typography
                            sx={{
                                color:
                                    "#8D9BAD",

                                mt:
                                    0.8,

                                fontSize:
                                    13,

                                lineHeight:
                                    1.65,
                            }}
                        >
                            This employee will be moved to inactive status.
                        </Typography>


                        {/* Employee card */}

                        {
                            deactivateTarget
                            ? (
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p:
                                            1.65,

                                        mt:
                                            2,

                                        display:
                                            "flex",

                                        alignItems:
                                            "center",

                                        justifyContent:
                                            "space-between",

                                        gap:
                                            2,

                                        borderRadius:
                                            2.2,

                                        border:
                                            "1px solid rgba(148,163,184,0.15)",

                                        background:
                                            "rgba(15,23,42,0.67)",
                                    }}
                                >

                                    <Box
                                        sx={{
                                            minWidth:
                                                0,
                                        }}
                                    >

                                        <Typography
                                            sx={{
                                                color:
                                                    "#F8FAFC",

                                                fontSize:
                                                    14,

                                                fontWeight:
                                                    800,

                                                whiteSpace:
                                                    "nowrap",

                                                overflow:
                                                    "hidden",

                                                textOverflow:
                                                    "ellipsis",
                                            }}
                                        >
                                            {
                                                deactivateTarget.full_name
                                            }
                                        </Typography>


                                        <Typography
                                            sx={{
                                                color:
                                                    "#F97316",

                                                fontSize:
                                                    11.5,

                                                fontWeight:
                                                    800,

                                                mt:
                                                    0.3,
                                            }}
                                        >
                                            {
                                                deactivateTarget.employee_code
                                            }
                                        </Typography>

                                    </Box>


                                    <Chip
                                        size="small"
                                        label="Active"
                                        sx={{
                                            color:
                                                "#34D399",

                                            border:
                                                "1px solid rgba(52,211,153,0.34)",

                                            background:
                                                "rgba(52,211,153,0.08)",

                                            fontWeight:
                                                750,
                                        }}
                                    />

                                </Paper>
                            )
                            : null
                        }


                        {/* Safety notice */}

                        <Box
                            sx={{
                                mt:
                                    1.5,

                                p:
                                    1.4,

                                display:
                                    "flex",

                                alignItems:
                                    "flex-start",

                                gap:
                                    1.1,

                                borderRadius:
                                    2,

                                border:
                                    "1px solid rgba(249,115,22,0.20)",

                                background:
                                    "rgba(249,115,22,0.055)",
                            }}
                        >

                            <Box
                                sx={{
                                    width:
                                        22,

                                    height:
                                        22,

                                    flex:
                                        "0 0 auto",

                                    display:
                                        "grid",

                                    placeItems:
                                        "center",

                                    borderRadius:
                                        "50%",

                                    color:
                                        "#F97316",

                                    border:
                                        "1px solid rgba(249,115,22,0.35)",

                                    fontSize:
                                        12,

                                    fontWeight:
                                        900,
                                }}
                            >
                                !
                            </Box>


                            <Typography
                                sx={{
                                    color:
                                        "#94A3B8",

                                    fontSize:
                                        11.7,

                                    lineHeight:
                                        1.55,
                                }}
                            >
                                Attendance, payroll, Yearly Bonus and employee history will remain preserved. Only the employee status will change to inactive.
                            </Typography>

                        </Box>


                        {
                            deactivateError
                            ? (
                                <Alert
                                    severity="error"
                                    sx={{
                                        mt:
                                            1.6,

                                        borderRadius:
                                            2,
                                    }}
                                >
                                    {deactivateError}
                                </Alert>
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

                            gap:
                                1,

                            borderTop:
                                "1px solid rgba(148,163,184,0.10)",

                            background:
                                "rgba(2,6,23,0.16)",
                        }}
                    >

                        <Button
                            variant="outlined"
                            onClick={
                                closeDeactivate
                            }
                            disabled={
                                deactivateBusy
                            }
                            sx={{
                                height:
                                    40,

                                minWidth:
                                    100,

                                color:
                                    "#94A3B8",

                                borderColor:
                                    "rgba(148,163,184,0.26)",

                                textTransform:
                                    "none",

                                fontWeight:
                                    750,

                                "&:hover": {
                                    color:
                                        "#E2E8F0",

                                    borderColor:
                                        "rgba(148,163,184,0.50)",

                                    background:
                                        "rgba(148,163,184,0.07)",
                                },
                            }}
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            onClick={
                                () =>
                                    void confirmDeactivate()
                            }
                            disabled={
                                deactivateBusy
                            }
                            startIcon={
                                deactivateBusy
                                    ? (
                                        <CircularProgress
                                            size={16}
                                            color="inherit"
                                        />
                                    )
                                    : (
                                        <PersonOffOutlined
                                            sx={{
                                                fontSize:
                                                    "18px !important",
                                            }}
                                        />
                                    )
                            }
                            sx={{
                                height:
                                    40,

                                minWidth:
                                    190,

                                color:
                                    "#FFF",

                                textTransform:
                                    "none",

                                fontWeight:
                                    850,

                                border:
                                    "1px solid rgba(248,113,113,0.46)",

                                background:
                                    "linear-gradient(135deg, #EF4444 0%, #DC2626 100%)",

                                boxShadow:
                                    "0 7px 22px rgba(239,68,68,0.18)",

                                "&:hover": {
                                    background:
                                        "linear-gradient(135deg, #F87171 0%, #EF4444 100%)",

                                    boxShadow:
                                        "0 9px 26px rgba(239,68,68,0.26)",
                                },

                                "&.Mui-disabled": {
                                    color:
                                        "rgba(255,255,255,0.55)",

                                    background:
                                        "rgba(239,68,68,0.28)",
                                },
                            }}
                        >

                            {
                                deactivateBusy
                                    ? "Deactivating..."
                                    : "Deactivate Employee"
                            }

                        </Button>

                    </DialogActions>

                </Dialog>


                {/* ====================================================
                    SPECTRA EMPLOYEE PAYROLL DIALOG V1
                ==================================================== */}

                <Dialog
                    open={
                        payrollOpen
                    }
                    onClose={
                        closePayroll
                    }
                    fullWidth
                    maxWidth="xl"
                    PaperProps={{
                        sx: {
                            borderRadius:
                                3,

                            border:
                                "1px solid rgba(148,163,184,0.18)",

                            background:
                                "#0A1524",

                            backgroundImage:
                                "none",

                            minHeight:
                                "78vh",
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

                            gap:
                                2,

                            borderBottom:
                                "1px solid rgba(148,163,184,0.12)",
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
                                        19,
                                }}
                            >
                                Payroll & Yearly Bonus
                            </Typography>

                            <Typography
                                sx={{
                                    color:
                                        "#34D399",

                                    fontSize:
                                        12,

                                    fontWeight:
                                        750,

                                    mt:
                                        0.25,
                                }}
                            >
                                {
                                    payrollEmployee
                                        ? `${payrollEmployee.employee_code}`
                                        : ""
                                }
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
                            }}
                        >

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
                                    refreshPayroll
                                }
                                disabled={
                                    payrollBusy
                                }
                                sx={{
                                    height:
                                        38,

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


                            <IconButton
                                size="small"
                                onClick={
                                    closePayroll
                                }
                                disabled={
                                    payrollBusy
                                }
                            >
                                <CloseOutlined />
                            </IconButton>

                        </Box>

                    </DialogTitle>


                    <DialogContent
                        sx={{
                            pt:
                                "20px !important",
                        }}
                    >

                        {
                            payrollError
                            ? (
                                <Alert
                                    severity="error"
                                    sx={{
                                        mb:
                                            2,
                                    }}
                                >
                                    {payrollError}
                                </Alert>
                            )
                            : null
                        }


                        <Box
                            sx={{
                                display:
                                    "flex",

                                alignItems:
                                    "center",

                                gap:
                                    1.2,

                                flexWrap:
                                    "wrap",

                                mb:
                                    2,
                            }}
                        >

                            <TextField
                                select
                                size="small"
                                label="Month"
                                value={
                                    payrollMonth
                                }
                                onChange={
                                    (
                                        event
                                    ) => {

                                        const month =
                                            Number(
                                                event.target.value
                                            );


                                        setPayrollMonth(
                                            month
                                        );


                                        if (
                                            payrollEmployee
                                        ) {

                                            void loadPayrollData(
                                                payrollEmployee,
                                                payrollYear,
                                                month
                                            );

                                        }

                                    }
                                }
                                sx={{
                                    ...fieldSx,

                                    minWidth:
                                        150,
                                }}
                            >

                                {
                                    [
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
                                    ].map(
                                        (
                                            label,
                                            index
                                        ) => (

                                            <MenuItem
                                                key={
                                                    label
                                                }
                                                value={
                                                    index
                                                    +
                                                    1
                                                }
                                            >
                                                {label}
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
                                    payrollYear
                                }
                                onChange={
                                    (
                                        event
                                    ) => {

                                        const year =
                                            Number(
                                                event.target.value
                                            );


                                        setPayrollYear(
                                            year
                                        );


                                        if (
                                            payrollEmployee
                                        ) {

                                            void loadPayrollData(
                                                payrollEmployee,
                                                year,
                                                payrollMonth
                                            );

                                        }

                                    }
                                }
                                sx={{
                                    ...fieldSx,

                                    minWidth:
                                        125,
                                }}
                            >

                                {
                                    Array.from(
                                        {
                                            length:
                                                7,
                                        },
                                        (
                                            _,
                                            index
                                        ) =>
                                            new Date().getFullYear()
                                            -
                                            3
                                            +
                                            index
                                    ).map(
                                        (
                                            year
                                        ) => (

                                            <MenuItem
                                                key={
                                                    year
                                                }
                                                value={
                                                    year
                                                }
                                            >
                                                {year}
                                            </MenuItem>
                                        )
                                    )
                                }

                            </TextField>


                            {
                                selectedPayrollSnapshot
                                ? (
                                    <Chip
                                        size="small"
                                        label="Finalized"
                                        sx={{
                                            color:
                                                "#34D399",

                                            border:
                                                "1px solid rgba(52,211,153,0.38)",

                                            background:
                                                "rgba(52,211,153,0.08)",

                                            fontWeight:
                                                750,
                                        }}
                                    />
                                )
                                : (
                                    <Chip
                                        size="small"
                                        label="Live Preview"
                                        sx={{
                                            color:
                                                "#38BDF8",

                                            border:
                                                "1px solid rgba(56,189,248,0.38)",

                                            background:
                                                "rgba(56,189,248,0.08)",

                                            fontWeight:
                                                750,
                                        }}
                                    />
                                )
                            }

                        </Box>


                        {
                            payrollBusy
                            &&
                            !payrollPreview
                            ? (
                                <Box
                                    sx={{
                                        minHeight:
                                            300,

                                        display:
                                            "grid",

                                        placeItems:
                                            "center",
                                    }}
                                >
                                    <CircularProgress
                                        size={30}
                                    />
                                </Box>
                            )
                            : (
                                <>

                                    <Typography
                                        sx={{
                                            color:
                                                "#34D399",

                                            fontSize:
                                                11,

                                            fontWeight:
                                                850,

                                            letterSpacing:
                                                1.2,

                                            mb:
                                                1,
                                        }}
                                    >
                                        MONTHLY PAYROLL CALCULATION
                                    </Typography>


                                    <Box
                                        sx={{
                                            display:
                                                "grid",

                                            gridTemplateColumns: {
                                                xs:
                                                    "1fr",
                                                md:
                                                    "repeat(2, minmax(0,1fr))",
                                                xl:
                                                    "repeat(4, minmax(0,1fr))",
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
                                                    "Basic Salary",
                                                    `৳ ${formatMoney(payrollNumbers.basic)}`,
                                                    "#A78BFA",
                                                ],

                                                [
                                                    "Overtime",
                                                    `${formatMoney(payrollNumbers.overtimeHours)} hr`,
                                                    "#60A5FA",
                                                ],

                                                [
                                                    "Breakfast Allowance",
                                                    `${payrollNumbers.dutyDays} days`,
                                                    "#FBBF24",
                                                ],

                                                [
                                                    "Namaz Bonus",
                                                    `${payrollNumbers.prayerCount} waqt`,
                                                    "#34D399",
                                                ],

                                                [
                                                    "Gross Salary",
                                                    `৳ ${formatMoney(
                                                        payrollNumbers.gross
                                                    )}`,
                                                    "#38BDF8",
                                                ],

                                                [
                                                    "Total Deduction",
                                                    `৳ ${formatMoney(
                                                        selectedPayrollSnapshot
                                                            ? Number(
                                                                selectedPayrollSnapshot.deduction ??
                                                                0
                                                            )
                                                            : (
                                                                Number(
                                                                    payrollPreview?.deductions?.automatic_deduction ??
                                                                    0
                                                                )
                                                                +
                                                                Number(
                                                                    payrollDeduction ||
                                                                    0
                                                                )
                                                            )
                                                    )}`,
                                                    "#F87171",
                                                ],

                                                [
                                                    "Net Salary",
                                                    `৳ ${formatMoney(
                                                        selectedPayrollSnapshot
                                                            ? Number(
                                                                selectedPayrollSnapshot.net_salary ??
                                                                0
                                                            )
                                                            : Math.max(
                                                                0,
                                                                Number(
                                                                    payrollNumbers.gross ||
                                                                    0
                                                                )
                                                                -
                                                                (
                                                                    Number(
                                                                        payrollPreview?.deductions?.automatic_deduction ??
                                                                        0
                                                                    )
                                                                    +
                                                                    Number(
                                                                        payrollDeduction ||
                                                                        0
                                                                    )
                                                                )
                                                            )
                                                    )}`,
                                                    "#F97316",
                                                ],

                                                ["Payroll Status",
                                                    selectedPayrollSnapshot
                                                        ? "Finalized"
                                                        : "Live Preview",
                                                    selectedPayrollSnapshot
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
                                                                1.5,

                                                            minHeight:
                                                                86,

                                                            border:
                                                                `1px solid ${color}30`,

                                                            background:
                                                                `${color}0A`,

                                                            borderRadius:
                                                                2,
                                                        }}
                                                    >

                                                        <Typography
                                                            sx={{
                                                                color:
                                                                    "#718096",

                                                                fontSize:
                                                                    11,

                                                                fontWeight:
                                                                    700,

                                                                mb:
                                                                    0.65,
                                                            }}
                                                        >
                                                            {label}
                                                        </Typography>

                                                        <Typography
                                                            sx={{
                                                                color,

                                                                fontWeight:
                                                                    800,

                                                                fontSize:
                                                                    14,
                                                            }}
                                                        >
                                                            {value}
                                                        </Typography>

                                                    </Paper>
                                                )
                                            )
                                        }

                                    </Box>


                                                                        {/* SPECTRA PAYROLL DEDUCTION AUDIT UI V1 */}

                                    <Typography
                                        sx={{
                                            color:
                                                "#F87171",

                                            fontSize:
                                                11,

                                            fontWeight:
                                                850,

                                            letterSpacing:
                                                1.1,

                                            mb:
                                                1,
                                        }}
                                    >
                                        DEDUCTION & LEAVE AUDIT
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

                                                xl:
                                                    "repeat(3, minmax(0,1fr))",
                                            },

                                            gap:
                                                1.1,

                                            mb:
                                                1.5,
                                        }}
                                    >

                                        {
                                            [
                                                [
                                                    "Paid Leave",
                                                    `${Number(
                                                        selectedPayrollSnapshot?.paid_leave_days ??
                                                        payrollPreview?.attendance?.paid_leave_days ??
                                                        payrollPreview?.deductions?.paid_leave_days ??
                                                        0
                                                    )} day`,
                                                    "#A78BFA",
                                                ],

                                                [
                                                    "Unpaid Leave Deduction",
                                                    `${Number(
                                                        selectedPayrollSnapshot?.unpaid_leave_days ??
                                                        payrollPreview?.attendance?.unpaid_leave_days ??
                                                        payrollPreview?.deductions?.unpaid_leave_days ??
                                                        0
                                                    )} day`,
                                                    "#F97316",
                                                ],

                                                [
                                                    "Absent Deduction",
                                                    `${Number(
                                                        selectedPayrollSnapshot?.absent_days ??
                                                        payrollPreview?.attendance?.absent_days ??
                                                        payrollPreview?.deductions?.absent_days ??
                                                        0
                                                    )} day`,
                                                    "#FB7185",
                                                ],

                                                [
                                                    "Automatic Deduction",
                                                    `৳ ${formatMoney(
                                                        selectedPayrollSnapshot
                                                            ? Number(selectedPayrollSnapshot.automatic_deduction ?? 0)
                                                            : Number(payrollPreview?.deductions?.automatic_deduction ?? 0)
                                                    )}`,
                                                    "#F87171",
                                                ],

                                                [
                                                    "Manual Deduction",
                                                    `৳ ${formatMoney(
                                                        selectedPayrollSnapshot
                                                            ? Number(selectedPayrollSnapshot.manual_deduction ?? 0)
                                                            : Number(payrollDeduction || 0)
                                                    )}`,
                                                    "#FBBF24",
                                                ],

                                                [
                                                    "Total Deduction",
                                                    `৳ ${formatMoney(
                                                        selectedPayrollSnapshot
                                                            ? Number(selectedPayrollSnapshot.deduction ?? 0)
                                                            : (
                                                                Number(payrollPreview?.deductions?.automatic_deduction ?? 0)
                                                                +
                                                                Number(payrollDeduction || 0)
                                                            )
                                                    )}`,
                                                    "#EF4444",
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
                                                                `1px solid ${color}30`,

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

                                                                mb:
                                                                    0.65,
                                                            }}
                                                        >
                                                            {label}
                                                        </Typography>


                                                        <Typography
                                                            sx={{
                                                                color,

                                                                fontSize:
                                                                    13.5,

                                                                fontWeight:
                                                                    850,
                                                            }}
                                                        >
                                                            {value}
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

                                            gridTemplateColumns: {
                                                xs:
                                                    "1fr",
                                                md:
                                                    "180px minmax(0,1fr) auto",
                                            },

                                            gap:
                                                1.2,

                                            alignItems:
                                                "start",

                                            mb:
                                                3,
                                        }}
                                    >

                                        <TextField
                                            label="Manual Deduction"
                                            type="number"
                                            size="small"
                                            value={
                                                payrollDeduction
                                            }
                                            disabled={
                                                Boolean(
                                                    selectedPayrollSnapshot
                                                )
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    setPayrollDeduction(
                                                        event.target.value
                                                    )
                                            }
                                            inputProps={{
                                                min:
                                                    0,
                                            }}
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="Payroll Note"
                                            size="small"
                                            value={
                                                payrollNote
                                            }
                                            disabled={
                                                Boolean(
                                                    selectedPayrollSnapshot
                                                )
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    setPayrollNote(
                                                        event.target.value
                                                    )
                                            }
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <Button
                                            variant="contained"
                                            disabled={
                                                payrollBusy
                                                ||
                                                Boolean(
                                                    selectedPayrollSnapshot
                                                )
                                            }
                                            onClick={
                                                () =>
                                                    void finalizePayroll()
                                            }
                                            sx={{
                                                height:
                                                    40,

                                                minWidth:
                                                    150,

                                                textTransform:
                                                    "none",

                                                fontWeight:
                                                    850,

                                                background:
                                                    "#34D399",

                                                color:
                                                    "#052E24",

                                                "&:hover": {
                                                    background:
                                                        "#6EE7B7",
                                                },
                                            }}
                                        >
                                            {
                                                selectedPayrollSnapshot
                                                    ? "Finalized"
                                                    : "Finalize Payroll"
                                            }
                                        </Button>

                                    </Box>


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

                                            mb:
                                                1,
                                        }}
                                    >
                                        YEARLY BONUS LEDGER
                                    </Typography>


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
                                                1.2,

                                            mb:
                                                1.5,
                                        }}
                                    >

                                        {
                                            [
                                                [
                                                    "Yearly Entitlement",
                                                    `৳ ${formatMoney(yearlyBonus?.entitlement_amount ?? 0)}`,
                                                    "#A78BFA",
                                                ],

                                                [
                                                    "Paid",
                                                    `৳ ${formatMoney(yearlyBonus?.paid_amount ?? 0)}`,
                                                    "#34D399",
                                                ],

                                                [
                                                    "Due",
                                                    `৳ ${formatMoney(yearlyBonus?.due_amount ?? 0)}`,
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
                                                        key={
                                                            label
                                                        }
                                                        elevation={0}
                                                        sx={{
                                                            p:
                                                                1.5,

                                                            border:
                                                                `1px solid ${color}30`,

                                                            background:
                                                                `${color}0A`,

                                                            borderRadius:
                                                                2,
                                                        }}
                                                    >

                                                        <Typography
                                                            sx={{
                                                                color:
                                                                    "#718096",

                                                                fontSize:
                                                                    11,

                                                                fontWeight:
                                                                    700,
                                                            }}
                                                        >
                                                            {label}
                                                        </Typography>

                                                        <Typography
                                                            sx={{
                                                                color,

                                                                mt:
                                                                    0.45,

                                                                fontSize:
                                                                    18,

                                                                fontWeight:
                                                                    850,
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
                                                "#718096",

                                            fontSize:
                                                11.5,

                                            mb:
                                                1.4,
                                        }}
                                    >
                                        {
                                            yearlyBonus?.locked
                                                ? `Entitlement locked at Basic Salary snapshot: ৳ ${formatMoney(selectedPayrollSnapshot?.basic_salary || 0)}`
                                                : "First installment will lock this year's Basic Salary as the Yearly Bonus entitlement."
                                        }
                                    </Typography>


                                    <Box
                                        sx={{
                                            display:
                                                "grid",

                                            gridTemplateColumns: {
                                                xs:
                                                    "1fr",
                                                md:
                                                    "180px 180px minmax(0,1fr) auto",
                                            },

                                            gap:
                                                1.2,

                                            alignItems:
                                                "start",

                                            mb:
                                                2,
                                        }}
                                    >

                                        <TextField
                                            label="Installment Amount"
                                            type="number"
                                            size="small"
                                            value={
                                                yearlyInstallment
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    setYearlyInstallment(
                                                        event.target.value
                                                    )
                                            }
                                            inputProps={{
                                                min:
                                                    0,
                                            }}
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <TextField
                                            label="Payment Date"
                                            type="date"
                                            size="small"
                                            value={
                                                yearlyInstallmentDate
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    setYearlyInstallmentDate(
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
                                            label="Installment Note"
                                            size="small"
                                            value={
                                                yearlyInstallmentNote
                                            }
                                            onChange={
                                                (
                                                    event
                                                ) =>
                                                    setYearlyInstallmentNote(
                                                        event.target.value
                                                    )
                                            }
                                            sx={
                                                fieldSx
                                            }
                                        />


                                        <Button
                                            variant="outlined"
                                            disabled={
                                                payrollBusy
                                                ||
                                                Number(
                                                    yearlyBonus?.due_amount
                                                    ||
                                                    0
                                                ) <=
                                                    0
                                            }
                                            onClick={
                                                () =>
                                                    void addYearlyBonusInstallment()
                                            }
                                            sx={{
                                                height:
                                                    40,

                                                minWidth:
                                                    145,

                                                textTransform:
                                                    "none",

                                                fontWeight:
                                                    800,

                                                color:
                                                    "#F97316",

                                                borderColor:
                                                    "rgba(249,115,22,0.58)",

                                                "&:hover": {
                                                    borderColor:
                                                        "#F97316",

                                                    background:
                                                        "rgba(249,115,22,0.09)",
                                                },
                                            }}
                                        >
                                            Add Installment
                                        </Button>

                                    </Box>


                                    {
                                        Array.isArray(
                                            yearlyBonus?.installments
                                        )
                                        &&
                                        yearlyBonus.installments.length >
                                            0
                                        ? (
                                            <TableContainer
                                                component={
                                                    Paper
                                                }
                                                sx={{
                                                    mb:
                                                        3,

                                                    border:
                                                        "1px solid rgba(148,163,184,0.12)",

                                                    background:
                                                        "rgba(15,23,42,0.42)",
                                                }}
                                            >

                                                <Table size="small">

                                                    <TableHead>

                                                        <TableRow>

                                                            <TableCell>
                                                                Date
                                                            </TableCell>

                                                            <TableCell align="right">
                                                                Amount
                                                            </TableCell>

                                                            <TableCell>
                                                                Note
                                                            </TableCell>

                                                        </TableRow>

                                                    </TableHead>

                                                    <TableBody>

                                                        {
                                                            yearlyBonus.installments.map(
                                                                (
                                                                    row:
                                                                        any
                                                                ) => (

                                                                    <TableRow
                                                                        key={
                                                                            row.id
                                                                        }
                                                                    >

                                                                        <TableCell>
                                                                            {row.payment_date}
                                                                        </TableCell>

                                                                        <TableCell
                                                                            align="right"
                                                                            sx={{
                                                                                color:
                                                                                    "#34D399",

                                                                                fontWeight:
                                                                                    750,
                                                                            }}
                                                                        >
                                                                            {"৳"}{" "}
                                                                            {
                                                                                formatMoney(
                                                                                    row.amount
                                                                                )
                                                                            }
                                                                        </TableCell>

                                                                        <TableCell>
                                                                            {row.note || "N/A"}
                                                                        </TableCell>

                                                                    </TableRow>
                                                                )
                                                            )
                                                        }

                                                    </TableBody>

                                                </Table>

                                            </TableContainer>
                                        )
                                        : null
                                    }


                                    <Typography
                                        sx={{
                                            color:
                                                "#60A5FA",

                                            fontSize:
                                                11,

                                            fontWeight:
                                                850,

                                            letterSpacing:
                                                1.2,

                                            mb:
                                                1,
                                        }}
                                    >
                                        PAYROLL HISTORY
                                    </Typography>


                                    <TableContainer
                                        component={
                                            Paper
                                        }
                                        sx={{
                                            border:
                                                "1px solid rgba(148,163,184,0.12)",

                                            background:
                                                "rgba(15,23,42,0.42)",
                                        }}
                                    >

                                        <Table
                                            size="small"
                                            sx={{
                                                minWidth:
                                                    900,
                                            }}
                                        >

                                            <TableHead>

                                                <TableRow>

                                                    <TableCell>
                                                        Period
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        Basic
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        OT
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        Breakfast
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        Namaz
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        Gross
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        Deduction
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        Net
                                                    </TableCell>

                                                </TableRow>

                                            </TableHead>


                                            <TableBody>

                                                {
                                                    payrollHistory.length ===
                                                        0
                                                    ? (
                                                        <TableRow>

                                                            <TableCell
                                                                colSpan={8}
                                                                align="center"
                                                                sx={{
                                                                    py:
                                                                        4,

                                                                    color:
                                                                        "#718096",
                                                                }}
                                                            >
                                                                No finalized payroll yet.
                                                            </TableCell>

                                                        </TableRow>
                                                    )
                                                    : payrollHistory.map(
                                                        (
                                                            row:
                                                                any
                                                        ) => (

                                                            <TableRow
                                                                key={
                                                                    row.id
                                                                }
                                                            >

                                                                <TableCell>
                                                                    {
                                                                        `${String(row.payroll_month).padStart(2, "0")}/${row.payroll_year}`
                                                                    }
                                                                </TableCell>

                                                                {
                                                                    [
                                                                        row.basic_salary,
                                                                        row.overtime_amount,
                                                                        row.breakfast_allowance_amount,
                                                                        row.namaz_bonus_amount,
                                                                        row.gross_salary,
                                                                        row.deduction,
                                                                        row.net_salary,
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
                                                                                    fontWeight:
                                                                                        index ===
                                                                                            6
                                                                                            ? 800
                                                                                            : 600,

                                                                                    color:
                                                                                        index ===
                                                                                            6
                                                                                            ? "#34D399"
                                                                                            : "#CBD5E1",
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

                                                            </TableRow>
                                                        )
                                                    )
                                                }

                                            </TableBody>

                                        </Table>

                                    </TableContainer>

                                </>
                            )
                        }

                    </DialogContent>


                    <DialogActions
                        sx={{
                            px:
                                3,

                            py:
                                1.8,

                            borderTop:
                                "1px solid rgba(148,163,184,0.12)",
                        }}
                    >

                        <Button
                            onClick={
                                closePayroll
                            }
                            disabled={
                                payrollBusy
                            }
                            sx={{
                                color:
                                    "#CBD5E1",

                                textTransform:
                                    "none",
                            }}
                        >
                            Close
                        </Button>

                    </DialogActions>

                </Dialog>

            </Box>

        </DashboardLayout>
    );
}

