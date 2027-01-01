
// SPECTRA_PHASE2D_ROUTE_LAZY_LOADING
import { lazy, Suspense, type ReactNode } from "react";
import "../styles/spectra-route-loading.css";

import {
    createHashRouter,
    Navigate,
} from "react-router-dom";








/* SPECTRA SUPPLIER MANAGEMENT V1 */




















import ProtectedRoute from "./ProtectedRoute";
import GuestRoute from "./GuestRoute";






const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const SignupPage = lazy(() => import("../pages/auth/SignupPage"));
const DashboardPage = lazy(() => import("../pages/dashboard/DashboardPage"));
const CustomersPage = lazy(() => import("../pages/crm/CustomersPage"));

const CustomerReviewPage =
    lazy(() =>
        import("../pages/customer-review/CustomerReviewPage")
    );


const CustomerComplaintPage =
    lazy(() =>
        import("../pages/customer-complaint/CustomerComplaintPage")
    );
const SuppliersPage = lazy(() => import("../pages/suppliers/SuppliersPage"));
const WorkOrdersPage = lazy(() => import("../pages/workorders/WorkOrdersPage"));
const InvoicesPage = lazy(() => import("../pages/invoices/InvoicesPage"));
/* SPECTRA PURCHASE MANAGEMENT UI V1 */
const PurchaseManagementPage = lazy(() => import("../pages/purchases/PurchaseManagementPage"));
/* SPECTRA INVENTORY STOCK LEDGER & VALUATION REPORT V1 */
const InventoryStockLedgerReport = lazy(() => import("../pages/reports/InventoryStockLedgerReport"));
/* SPECTRA PURCHASE ORDER + GRN ACCOUNTING V1 */
const PurchaseOrderGrnPage = lazy(() => import("../pages/purchases/PurchaseOrderGrnPage"));
/* SPECTRA THREE-WAY MATCHING V1 */
const ThreeWayMatchingPage = lazy(() => import("../pages/purchases/ThreeWayMatchingPage"));
/* SPECTRA SUPPLIER INVOICE AP SETTLEMENT V1 */
const SupplierInvoiceApSettlementPage = lazy(() => import("../pages/purchases/SupplierInvoiceApSettlementPage"));
/* SPECTRA SUPPLIER INVOICE AP AGING V1 */
const SupplierInvoiceApAgingReport = lazy(() => import("../pages/reports/SupplierInvoiceApAgingReport"));
/* SPECTRA SUPPLIER PAYMENT RUN V1 */
const SupplierPaymentRunPage = lazy(() => import("../pages/purchases/SupplierPaymentRunPage"));
/* SPECTRA SUPPLIER PAYMENT MAKER-CHECKER V1 */
const SupplierPaymentApprovalPage = lazy(() => import("../pages/purchases/SupplierPaymentApprovalPage"));
const PaymentsPage = lazy(() => import("../pages/payments/PaymentsPage"));
const ExpensesPage = lazy(() => import("../pages/expenses/ExpensesPage"));
const FinancePage = lazy(() => import("../pages/finance/FinancePage"));
const PartnersPage = lazy(() => import("../pages/partners/PartnersPage"));
const AssetsPage = lazy(() => import("../pages/assets/AssetsPage"));
const LiabilitiesPage = lazy(() => import("../pages/liabilities/LiabilitiesPage"));
const EmployeesPage = lazy(() => import("../pages/employees/EmployeesPage"));
const ApprovalCenterPage = lazy(() => import("../pages/approval/ApprovalCenterPage"));
const ActiveModulePage = lazy(() => import("../pages/shared/ActiveModulePage"));
const SettingsPage = lazy(() => import("../pages/settings/SettingsPage"));
const ReportsStatementsPage = lazy(() => import("../pages/reports/ReportsStatementsPage"));
const AttendancePage = lazy(() => import("../pages/attendance/AttendancePage"));
const PayrollPage = lazy(() => import("../pages/payroll/PayrollPage"));
const AuditCenterPage = lazy(() => import("../pages/audit/AuditCenterPage"));

function RouteLoadingFallback() {
    return (
        <div
            className="spectra-route-loader"
            role="status"
            aria-live="polite"
            aria-label="Spectra ERP module is loading"
        >
            <div
                className="spectra-route-loader__ambient spectra-route-loader__ambient--orange"
                aria-hidden="true"
            />

            <div
                className="spectra-route-loader__ambient spectra-route-loader__ambient--cyan"
                aria-hidden="true"
            />

            <section className="spectra-route-loader__panel">
                <header className="spectra-route-loader__brand">
                    <span
                        className="spectra-route-loader__mark"
                        aria-hidden="true"
                    >
                        S
                    </span>

                    <span className="spectra-route-loader__brand-copy">
                        <strong>SPECTRA ERP</strong>
                        <small>SECURE BUSINESS WORKSPACE</small>
                    </span>

                    <span className="spectra-route-loader__live">
                        <i aria-hidden="true" />
                        SECURE
                    </span>
                </header>

                <div className="spectra-route-loader__body">
                    <div
                        className="spectra-route-loader__visual"
                        aria-hidden="true"
                    >
                        <span className="spectra-route-loader__orbit spectra-route-loader__orbit--outer" />
                        <span className="spectra-route-loader__orbit spectra-route-loader__orbit--inner" />

                        <span className="spectra-route-loader__core">
                            <i />
                            <i />
                        </span>
                    </div>

                    <div className="spectra-route-loader__copy">
                        <span className="spectra-route-loader__eyebrow">
                            MODULE INITIALIZATION
                        </span>

                        <h1>
                            নিরাপদ কর্মক্ষেত্র প্রস্তুত হচ্ছে
                        </h1>

                        <p>
                            আপনার নির্বাচিত ERP মডিউল দ্রুত ও নিরাপদভাবে লোড করা হচ্ছে।
                        </p>

                        <small>
                            Preparing your secure Spectra workspace…
                        </small>
                    </div>

                    <div
                        className="spectra-route-loader__progress"
                        aria-hidden="true"
                    >
                        <span />
                    </div>
                </div>

                <footer className="spectra-route-loader__footer">
                    <span>
                        <i aria-hidden="true" />
                        যাচাইকৃত নিরাপদ সংযোগ
                    </span>

                    <span>
                        অনুগ্রহ করে একটু অপেক্ষা করুন
                    </span>
                </footer>
            </section>
        </div>
    );
}

function lazyRoute(element: ReactNode) {
    return (
        <Suspense fallback={<RouteLoadingFallback />}>
            {element}
        </Suspense>
    );
}

const router =
    createHashRouter([

        {
            path: "/login",

            element: lazyRoute(
                <GuestRoute>
                    <LoginPage />
                </GuestRoute>
            ),
        },


        {
            path: "/signup",

            element: lazyRoute(
                <GuestRoute>
                    <SignupPage />
                </GuestRoute>
            ),
        },


        {
            path: "/",

            element: lazyRoute(
                <ProtectedRoute>
                    <DashboardPage />
                </ProtectedRoute>
            ),
        },


        {
            path: "/crm",

            element: lazyRoute(
                <ProtectedRoute>
                    <CustomersPage />
                </ProtectedRoute>
            ),
        },


        {
            path: "/customers",

            element: lazyRoute(
                <Navigate
                    to="/crm"
                    replace
                />
            ),
        },


        {
            path: "/customer-review",

            element: lazyRoute(
                <ProtectedRoute>
                    <CustomerReviewPage />
                </ProtectedRoute>
            ),
        },


        {
            path: "/customer-complaint",

            element: lazyRoute(
                <ProtectedRoute>
                    <CustomerComplaintPage />
                </ProtectedRoute>
            ),
        },




        /* SPECTRA SUPPLIER MANAGEMENT V1 */

        {
            path: "/suppliers",

            element: lazyRoute(
                <ProtectedRoute>
                    <SuppliersPage />
                </ProtectedRoute>
            ),
        },

        {
            path: "/work-orders",

            element: lazyRoute(
                <ProtectedRoute>
                    <WorkOrdersPage />
                </ProtectedRoute>
            ),
        },


        {
            path: "/workorders",

            element: lazyRoute(
                <Navigate
                    to="/work-orders"
                    replace
                />
            ),
        },


        {
            path: "/invoices",

            element: lazyRoute(
                <ProtectedRoute>
                    <InvoicesPage />
                </ProtectedRoute>
            ),
        },


        /* SPECTRA PURCHASE MANAGEMENT UI V1 */
        {
            path: "/purchases",
            element: lazyRoute(
                <ProtectedRoute>
                    <PurchaseManagementPage />
                </ProtectedRoute>
            ),
        },

        /* SPECTRA INVENTORY STOCK LEDGER & VALUATION REPORT V1 */
        /* SPECTRA PURCHASE ORDER + GRN ACCOUNTING V1 */
        /* SPECTRA THREE-WAY MATCHING V1 */
        /* SPECTRA SUPPLIER INVOICE AP SETTLEMENT V1 */
        /* SPECTRA SUPPLIER INVOICE AP AGING V1 */
        /* SPECTRA SUPPLIER PAYMENT RUN V1 */
        /* SPECTRA SUPPLIER PAYMENT MAKER-CHECKER V1 */
        { path: "/payment-approval", element: lazyRoute(<ProtectedRoute><SupplierPaymentApprovalPage /></ProtectedRoute>) },

        { path: "/payment-run", element: lazyRoute(<ProtectedRoute><SupplierPaymentRunPage /></ProtectedRoute>) },

        { path: "/ap-aging", element: lazyRoute(<ProtectedRoute><SupplierInvoiceApAgingReport /></ProtectedRoute>) },

        { path: "/ap-settlement", element: lazyRoute(<ProtectedRoute><SupplierInvoiceApSettlementPage /></ProtectedRoute>) },

        { path: "/three-way-match", element: lazyRoute(<ProtectedRoute><ThreeWayMatchingPage /></ProtectedRoute>) },

        { path: "/purchase-orders", element: lazyRoute(<ProtectedRoute><PurchaseOrderGrnPage /></ProtectedRoute>) },

        {
            path: "/inventory-stock-ledger",
            element: lazyRoute(
                <ProtectedRoute>
                    <InventoryStockLedgerReport />
                </ProtectedRoute>
            ),
        },

        {
            path: "/payments",

            element: lazyRoute(
                <ProtectedRoute>
                    <PaymentsPage />
                </ProtectedRoute>
            ),
        },

        {
            path: "/expenses",

            element: lazyRoute(
                <ProtectedRoute>
                    <ExpensesPage />
                </ProtectedRoute>
            ),
        },




        {
            path: "/approvals",

            element: lazyRoute(
                <ProtectedRoute>
                    <ApprovalCenterPage />
                </ProtectedRoute>
            ),
        },


        
        {
            path: "/finance",

            element: lazyRoute(
                <ProtectedRoute>
                    <FinancePage />
                </ProtectedRoute>
            ),
        },

        {
            path: "/partners",

            element: lazyRoute(
                <ProtectedRoute>
                    <PartnersPage />
                </ProtectedRoute>
            ),
        },



        {
            path: "/assets",

            element: lazyRoute(
                <ProtectedRoute>
                    <AssetsPage />
                </ProtectedRoute>
            ),
        },



        {
            path: "/liabilities",

            element: lazyRoute(
                <ProtectedRoute>
                    <LiabilitiesPage />
                </ProtectedRoute>
            ),
        },

        {
            path: "/employees",

            element: lazyRoute(
                <ProtectedRoute>
                    <EmployeesPage />
                </ProtectedRoute>
            ),
        },



        {
            path: "/attendance",

            element: lazyRoute(
                <ProtectedRoute>
                    <AttendancePage />
                </ProtectedRoute>
            ),
        },



        {
            path: "/payroll",

            element: lazyRoute(
                <ProtectedRoute>
                    <PayrollPage />
                </ProtectedRoute>
            ),
        },

        {
            path: "/reports",

            element: lazyRoute(
                <ProtectedRoute>
                    <ReportsStatementsPage />
                </ProtectedRoute>
            ),
        },

        {
            path: "/audit-center",

            element: lazyRoute(
                <ProtectedRoute>
                    <AuditCenterPage />
                </ProtectedRoute>
            ),
        },

        {
            path: "/settings",

            element: lazyRoute(
                <ProtectedRoute>
                    <SettingsPage />
                </ProtectedRoute>
            ),
        },


{
            path: "*",

            element: lazyRoute(
                <Navigate
                    to="/"
                    replace
                />
            ),
        },

    ]);


export default router;




