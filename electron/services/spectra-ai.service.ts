/* ============================================================
   SPECTRA AI PHASE 1A

   SECURITY MODEL
   ------------------------------------------------------------
   READ ONLY.

   This service:
   - reads ERP data
   - analyzes ERP data
   - can call OpenAI when configured
   - cannot execute ERP writes
   - does not expose API keys to renderer
   - does not store conversation in SQLite
============================================================ */

import axios
    from "axios";

import {
    getDb,
} from "../db/database";

import {
    ReportingService,
} from "./reporting.service";


interface AIHistoryItem {

    role:
        "user" |
        "assistant";

    content:
        string;
}


interface AIAskInput {

    question?:
        string;

    history?:
        AIHistoryItem[];

    mode?:
        "erp" |
        "global";
}


interface CustomerMatchContext {

    customer:
        any;

    summary:
        any;

    current_balance:
        number;

    rows:
        any[];
}


export class SpectraAIService {

    /* ========================================================
       PROVIDER
    ======================================================== */

    private static openAIKey():
        string {

        /*
         * SPECTRA FREE-ONLY GLOBAL AI V3
         * Paid OpenAI API credentials are intentionally ignored.
         */
        return "";
    }

    private static openAIModel():
        string {

        return String(
            process.env.SPECTRA_AI_MODEL
            ||
            "gpt-5.6"
        ).trim();
    }


    private static geminiKey():
        string {

        return String(
            process.env.GEMINI_API_KEY
            ||
            process.env.GOOGLE_API_KEY
            ||
            ""
        ).trim();
    }


    private static geminiModel():
        string {

        return String(
            process.env.SPECTRA_GEMINI_MODEL
            ||
            process.env.GEMINI_MODEL
            ||
            "gemini-3.5-flash"
        ).trim();
    }


    private static provider():
        "OpenAI" |
        "Gemini" |
        null {

        /*
         * SPECTRA FREE-ONLY GLOBAL AI V3
         *
         * Global cloud AI is intentionally restricted to Gemini.
         * OpenAI / other paid-provider fallbacks are never selected.
         *
         * The owner must keep the Google AI project on Free Tier.
         * Spectra cannot reliably inspect account-level billing state.
         */

        if (
            this.geminiKey()
        ) {

            return "Gemini";
        }

        return null;
    }

    static status() {

        const provider =
            this.provider();

        const configured =
            Boolean(provider);


        return {

            success:
                true,

            provider:
                provider
                ??
                "Local",

            configured,

            model:
                provider === "Gemini"
                    ? this.geminiModel()
                    : provider === "OpenAI"
                        ? this.openAIModel()
                        : null,

            mode:
                configured
                    ? "ERP + Global"
                    : "Local Read-Only Analytics",

            modes: {

                erp:
                    true,

                global:
                    configured,
            },

            read_only:
                true,

            database_writes:
                false,

            conversation_storage:
                false,
        };
    }


    /* ========================================================
       SAFE SQLITE HELPERS
    ======================================================== */

    private static tableExists(
        name:
            string
    ): boolean {

        const row =
            getDb()
                .prepare(`
                    SELECT
                        1
                            AS found

                    FROM sqlite_master

                    WHERE
                        type = 'table'
                        AND
                        name = ?

                    LIMIT 1
                `)
                .get(
                    name
                ) as
                    {
                        found:
                            number;
                    }
                    |
                    undefined;


        return Boolean(
            row?.found
        );
    }


    private static columns(
        table:
            string
    ): Set<string> {

        if (
            !/^[a-zA-Z0-9_]+$/
                .test(
                    table
                )
        ) {

            return new Set();
        }


        const rows =
            getDb()
                .prepare(
                    `PRAGMA table_info("${table}")`
                )
                .all() as
                    Array<{
                        name:
                            string;
                    }>;


        return new Set(
            rows.map(
                row =>
                    String(
                        row.name
                    )
            )
        );
    }


    private static numeric(
        value:
            unknown
    ): number {

        const result =
            Number(
                value
            );


        return Number.isFinite(
            result
        )
            ? result
            : 0;
    }


    /* ========================================================
       BASIC MASTER COUNTS
    ======================================================== */

    private static customerCount():
        number {

        if (
            !this.tableExists(
                "customers"
            )
        ) {

            return 0;
        }


        const columns =
            this.columns(
                "customers"
            );


        const sql =
            columns.has(
                "is_active"
            )
                ? `
                    SELECT
                        COUNT(*)
                            AS count

                    FROM customers

                    WHERE
                        is_active = 1
                `
                : `
                    SELECT
                        COUNT(*)
                            AS count

                    FROM customers
                `;


        const row =
            getDb()
                .prepare(
                    sql
                )
                .get() as {
                    count:
                        number;
                };


        return Number(
            row?.count ??
            0
        );
    }


    private static supplierSummary() {

        if (
            !this.tableExists(
                "suppliers"
            )
        ) {

            return {

                available:
                    false,

                active_suppliers:
                    0,

                opening_payable:
                    0,

                opening_advance:
                    0,
            };
        }


        const row =
            getDb()
                .prepare(`
                    SELECT
                        COUNT(
                            CASE
                                WHEN is_active = 1
                                THEN 1
                            END
                        ) AS active_suppliers,

                        COALESCE(
                            SUM(
                                CASE
                                    WHEN
                                        opening_balance_type =
                                        'Payable'

                                    THEN
                                        opening_balance

                                    ELSE
                                        0
                                END
                            ),
                            0
                        ) AS opening_payable,

                        COALESCE(
                            SUM(
                                CASE
                                    WHEN
                                        opening_balance_type =
                                        'Advance'

                                    THEN
                                        opening_balance

                                    ELSE
                                        0
                                END
                            ),
                            0
                        ) AS opening_advance

                    FROM suppliers
                `)
                .get() as any;


        return {

            available:
                true,

            active_suppliers:
                Number(
                    row?.active_suppliers ??
                    0
                ),

            opening_payable:
                this.numeric(
                    row?.opening_payable
                ),

            opening_advance:
                this.numeric(
                    row?.opening_advance
                ),
        };
    }


    /* ========================================================
       INVOICE AGGREGATE
    ======================================================== */

    private static invoiceSummary() {

        if (
            !this.tableExists(
                "invoices"
            )
        ) {

            return {

                available:
                    false,

                count:
                    0,

                total:
                    0,
            };
        }


        const columns =
            this.columns(
                "invoices"
            );


        const totalColumn =
            [
                "total_amount",
                "grand_total",
                "net_total",
                "total",
            ].find(
                candidate =>
                    columns.has(
                        candidate
                    )
            );


        let where =
            "";


        if (
            columns.has(
                "status"
            )
        ) {

            where = `
                WHERE
                    LOWER(
                        COALESCE(
                            status,
                            ''
                        )
                    )
                    NOT IN
                    (
                        'cancelled',
                        'canceled',
                        'void',
                        'deleted'
                    )
            `;
        }


        const countRow =
            getDb()
                .prepare(`
                    SELECT
                        COUNT(*)
                            AS count

                    FROM invoices

                    ${where}
                `)
                .get() as any;


        let total =
            0;


        if (totalColumn) {

            const totalRow =
                getDb()
                    .prepare(`
                        SELECT
                            COALESCE(
                                SUM(
                                    "${totalColumn}"
                                ),
                                0
                            ) AS total

                        FROM invoices

                        ${where}
                    `)
                    .get() as any;


            total =
                this.numeric(
                    totalRow?.total
                );
        }


        return {

            available:
                true,

            count:
                Number(
                    countRow?.count ??
                    0
                ),

            total,

            total_column:
                totalColumn ??
                null,
        };
    }


    /* ========================================================
       EXPENSE AGGREGATE
    ======================================================== */

    private static expenseSummary() {

        if (
            !this.tableExists(
                "expenses"
            )
        ) {

            return {

                available:
                    false,

                count:
                    0,

                total:
                    0,
            };
        }


        const columns =
            this.columns(
                "expenses"
            );


        const amountColumn =
            [
                "amount",
                "total_amount",
                "grand_total",
                "net_total",
                "total",
            ].find(
                candidate =>
                    columns.has(
                        candidate
                    )
            );


        let where =
            "";


        if (
            columns.has(
                "status"
            )
        ) {

            where = `
                WHERE
                    LOWER(
                        COALESCE(
                            status,
                            ''
                        )
                    )
                    NOT IN
                    (
                        'cancelled',
                        'canceled',
                        'void',
                        'deleted'
                    )
            `;
        }


        const countRow =
            getDb()
                .prepare(`
                    SELECT
                        COUNT(*)
                            AS count

                    FROM expenses

                    ${where}
                `)
                .get() as any;


        let total =
            0;


        if (amountColumn) {

            const totalRow =
                getDb()
                    .prepare(`
                        SELECT
                            COALESCE(
                                SUM(
                                    "${amountColumn}"
                                ),
                                0
                            ) AS total

                        FROM expenses

                        ${where}
                    `)
                    .get() as any;


            total =
                this.numeric(
                    totalRow?.total
                );
        }


        return {

            available:
                true,

            count:
                Number(
                    countRow?.count ??
                    0
                ),

            total,

            amount_column:
                amountColumn ??
                null,
        };
    }


    /* ========================================================
       PAYROLL FOUNDATION
    ======================================================== */

    private static payrollSummary() {

        if (
            !this.tableExists(
                "employee_payroll_snapshots"
            )
        ) {

            return {

                available:
                    false,

                snapshot_count:
                    0,
            };
        }


        const row =
            getDb()
                .prepare(`
                    SELECT
                        COUNT(*)
                            AS count

                    FROM employee_payroll_snapshots
                `)
                .get() as any;


        return {

            available:
                true,

            snapshot_count:
                Number(
                    row?.count ??
                    0
                ),
        };
    }


    /* ========================================================
       VERIFIED CUSTOMER OUTSTANDING
    ======================================================== */

    private static customerOutstanding() {

        try {

            const report:
                any =
                ReportingService
                    .customerOutstanding();


            const sourceRows =
                Array.isArray(
                    report?.rows
                )
                    ? report.rows
                    : [];


            const rows =
                sourceRows
                    .slice(
                        0,
                        25
                    )
                    .map(
                        (
                            row:
                                any
                        ) => ({

                            customer_code:
                                row?.customer_code
                                ??
                                row?.code
                                ??
                                null,

                            name:
                                row?.company_name
                                ||
                                row?.name
                                ||
                                null,

                            due:
                                this.numeric(
                                    row?.due
                                ),

                            advance:
                                this.numeric(
                                    row?.advance
                                ),

                            credit_limit:
                                this.numeric(
                                    row?.credit_limit
                                ),

                            status:
                                row?.status
                                ??
                                null,
                        })
                    );


            return {

                available:
                    true,

                summary: {

                    customer_count:
                        Number(
                            report
                                ?.summary
                                ?.customer_count
                            ??
                            sourceRows.length
                        ),

                    due_customers:
                        Number(
                            report
                                ?.summary
                                ?.due_customers
                            ??
                            0
                        ),

                    total_due:
                        this.numeric(
                            report
                                ?.summary
                                ?.total_due
                        ),

                    total_advance:
                        this.numeric(
                            report
                                ?.summary
                                ?.total_advance
                        ),

                    over_limit_customers:
                        Number(
                            report
                                ?.summary
                                ?.over_limit_customers
                            ??
                            0
                        ),
                },

                top_rows:
                    rows,
            };

        }
        catch (
            error:
                any
        ) {

            return {

                available:
                    false,

                error:
                    String(
                        error?.message
                        ??
                        "Customer Outstanding unavailable."
                    ),
            };
        }
    }


    /* ========================================================
       CUSTOMER QUESTION MATCH
    ======================================================== */

    private static normalized(
        value:
            unknown
    ): string {

        return String(
            value ??
            ""
        )
            .trim()
            .toLowerCase();
    }


    private static findCustomerContext(
        question:
            string
    ): CustomerMatchContext | null {

        try {

            const customers:
                any[] =
                ReportingService
                    .customerLedgerCustomers();


            if (
                !Array.isArray(
                    customers
                )
            ) {

                return null;
            }


            const query =
                this.normalized(
                    question
                );


            let best:
                any =
                null;

            let bestScore =
                0;


            for (
                const customer
                of customers
            ) {

                const candidates =
                    [
                        customer?.customer_code,
                        customer?.name,
                        customer?.company_name,
                    ]
                        .map(
                            value =>
                                this.normalized(
                                    value
                                )
                        )
                        .filter(
                            value =>
                                value.length >=
                                3
                        );


                let score =
                    0;


                for (
                    const candidate
                    of candidates
                ) {

                    if (
                        query.includes(
                            candidate
                        )
                    ) {

                        score =
                            Math.max(
                                score,
                                candidate.length +
                                    100
                            );
                    }


                    const words =
                        candidate
                            .split(
                                /\s+/
                            )
                            .filter(
                                word =>
                                    word.length >=
                                    4
                            );


                    for (
                        const word
                        of words
                    ) {

                        if (
                            query.includes(
                                word
                            )
                        ) {

                            score +=
                                word.length;
                        }
                    }
                }


                if (
                    score >
                    bestScore
                ) {

                    best =
                        customer;

                    bestScore =
                        score;
                }
            }


            if (
                !best ||
                bestScore <=
                    0
            ) {

                return null;
            }


            const ledger:
                any =
                ReportingService
                    .customerLedger({

                        customer_id:
                            best.id,

                        from_date:
                            null,

                        to_date:
                            null,
                    });


            const ledgerRows =
                Array.isArray(
                    ledger?.rows
                )
                    ? ledger.rows
                    : [];


            return {

                customer: {

                    id:
                        best.id,

                    customer_code:
                        best.customer_code
                        ??
                        null,

                    name:
                        best.name
                        ??
                        null,

                    company_name:
                        best.company_name
                        ??
                        null,
                },

                summary:
                    ledger?.summary
                    ??
                    {},

                current_balance:
                    this.numeric(
                        ledger
                            ?.summary
                            ?.current_balance
                    ),

                rows:
                    ledgerRows
                        .slice(
                            -60
                        )
                        .map(
                            (
                                row:
                                    any
                            ) => ({

                                date:
                                    row?.date
                                    ??
                                    null,

                                type:
                                    row?.type
                                    ??
                                    null,

                                document:
                                    row?.document
                                    ??
                                    null,

                                reference:
                                    row?.reference
                                    ??
                                    null,

                                description:
                                    row?.description
                                    ??
                                    null,

                                debit:
                                    this.numeric(
                                        row?.debit
                                    ),

                                credit:
                                    this.numeric(
                                        row?.credit
                                    ),

                                balance:
                                    this.numeric(
                                        row?.balance
                                    ),
                            })
                        ),
            };

        }
        catch {

            return null;
        }
    }


    /* ========================================================
       COMPLETE READ-ONLY SNAPSHOT
    ======================================================== */

    private static snapshot(
        question:
            string
    ) {

        return {

            generated_at:
                new Date()
                    .toISOString(),

            safety: {

                read_only:
                    true,

                database_writes:
                    false,
            },

            customers: {

                active_customer_count:
                    this.customerCount(),

                outstanding:
                    this.customerOutstanding(),
            },

            customer_match:
                this.findCustomerContext(
                    question
                ),

            suppliers:
                this.supplierSummary(),

            invoices:
                this.invoiceSummary(),

            expenses:
                this.expenseSummary(),

            payroll:
                this.payrollSummary(),
        };
    }


    /* ========================================================
       LOCAL FALLBACK
    ======================================================== */

    private static money(
        value:
            unknown
    ): string {

        return this.numeric(
            value
        ).toLocaleString(
            "en-US",
            {
                minimumFractionDigits:
                    2,

                maximumFractionDigits:
                    2,
            }
        );
    }


    private static localConversationAnswer(
        question:
            string
    ): string | null {

        const normalized =
            String(
                question
                ??
                ""
            )
                .trim()
                .toLowerCase()
                .replace(
                    /[?!.।,]+$/g,
                    ""
                )
                .trim();

        const english =
            this.shouldUseEnglish(
                question
            );

        if (
            /^(হাই|হ্যালো|হ্যালো নোভা|হাই নোভা|hello|hello nova|hi|hi nova|hey|hey nova|good morning|good afternoon|good evening)$/.test(
                normalized
            )
        ) {

            return english
                ? "Hello! I’m Spectra Nova—cheerful and ready to help. 😊 What would you like to know?"
                : "হ্যালো! আমি Spectra Nova—হাসিখুশি এবং সাহায্যের জন্য প্রস্তুত। 😊 কী জানতে চান?";
        }


        if (
            /^(কেমন আছ|কেমন আছো|কেমন আছেন|তুমি কেমন আছ|তুমি কেমন আছো|আপনি কেমন আছেন|how are you|how are you doing)$/.test(
                normalized
            )
        ) {

            return english
                ? "I’m doing great—cheerful and ready to help! 😊 How are you?"
                : "আমি ভালো আছি—হাসিখুশি আর সাহায্যের জন্য প্রস্তুত! 😊 আপনি কেমন আছেন?";
        }


        if (
            /^(আসসালামু আলাইকুম|আসসালামুয়ালাইকুম|সালাম|assalamu alaikum|as-salamu alaykum|salam)$/.test(
                normalized
            )
        ) {

            return english
                ? "Wa alaikum assalam! I’m well and ready to help. What can I do for you?"
                : "ওয়ালাইকুমুস সালাম! আলহামদুলিল্লাহ, আমি ভালো আছি এবং সাহায্যের জন্য প্রস্তুত। কীভাবে সাহায্য করতে পারি?";
        }


        if (
            /^(ধন্যবাদ|অনেক ধন্যবাদ|থ্যাংকস|thank you|thanks|thanks nova)$/.test(
                normalized
            )
        ) {

            return english
                ? "You’re very welcome! 😊 I’m here whenever you need help."
                : "আপনাকে স্বাগতম! 😊 প্রয়োজন হলেই আমাকে বলবেন।";
        }


        if (
            /^(তুমি কে|আপনি কে|তোমার নাম কি|তোমার নাম কী|who are you|what is your name|what's your name)$/.test(
                normalized
            )
        ) {

            return english
                ? "I’m Spectra Nova—your friendly dual-mode assistant for verified Spectra ERP data and general AI help."
                : "আমি Spectra Nova—verified Spectra ERP data এবং সাধারণ AI সহায়তার জন্য আপনার friendly dual-mode assistant।";
        }


        if (
            /^(সাহায্য|সাহায্য করো|আমাকে সাহায্য করো|কি করতে পারো|কী করতে পারো|help|help me|what can you do)$/.test(
                normalized
            )
        ) {

            return english
                ? "In Spectra ERP mode I can explain verified sales, invoices, customers, expenses and other available business data. Switch to Global mode for general knowledge, writing, coding and planning."
                : "Spectra ERP mode-এ verified sales, invoice, customer, expense ও পাওয়া business data বুঝিয়ে দিতে পারি। সাধারণ জ্ঞান, লেখা, coding বা planning-এর জন্য Global mode নির্বাচন করুন।";
        }


        return null;
    }


    private static localAnswer(
        question:
            string,
        snapshot:
            any
    ): string {

        const conversationAnswer =
            this.localConversationAnswer(
                question
            );


        if (conversationAnswer) {

            return conversationAnswer;
        }

        const bangla =
            !this.shouldUseEnglish(
                question
            );


        const matched =
            snapshot?.customer_match;


        if (matched) {

            const current =
                this.numeric(
                    matched.current_balance
                );


            const position =
                current >
                0
                    ? (
                        bangla
                            ? "পাওনা"
                            : "Due"
                    )
                    : current <
                        0
                        ? (
                            bangla
                                ? "অগ্রিম"
                                : "Advance"
                        )
                        : (
                            bangla
                                ? "সমন্বিত"
                                : "Settled"
                        );


            const amount =
                Math.abs(
                    current
                );


            if (bangla) {

                return [
                    `গ্রাহক: ${
                        matched.customer
                            ?.company_name
                        ||
                        matched.customer
                            ?.name
                        ||
                        "নাম পাওয়া যায়নি"
                    }`,
                    `বর্তমান অবস্থান: ${position} ৳${this.money(amount)}`,
                    `লেজার লেনদেন: ${
                        Array.isArray(
                            matched.rows
                        )
                            ? matched.rows.length
                            : 0
                    }`,
                    "",
                    "এটি verified Customer Ledger data থেকে তৈরি read-only analysis।",
                ].join(
                    "\n"
                );
            }


            return [
                `Customer: ${
                    matched.customer
                        ?.company_name
                    ||
                    matched.customer
                        ?.name
                    ||
                    "Unknown"
                }`,
                `Current Position: ${position} BDT ${this.money(amount)}`,
                `Ledger Transactions: ${
                    Array.isArray(
                        matched.rows
                    )
                        ? matched.rows.length
                        : 0
                }`,
                "",
                "This is read-only analysis from the verified Customer Ledger data.",
            ].join(
                "\n"
            );
        }


        const outstanding =
            snapshot
                ?.customers
                ?.outstanding;


        const totalDue =
            this.numeric(
                outstanding
                    ?.summary
                    ?.total_due
            );

        const totalAdvance =
            this.numeric(
                outstanding
                    ?.summary
                    ?.total_advance
            );


        const top =
            Array.isArray(
                outstanding
                    ?.top_rows
            )
                ? outstanding
                    .top_rows
                    .filter(
                        (
                            row:
                                any
                        ) =>
                            this.numeric(
                                row?.due
                            ) >
                            0
                    )
                    .slice(
                        0,
                        5
                    )
                : [];


        const asksOutstanding =
            /outstanding|due|receivable|বাকি|পাওনা|ডিউ/i
                .test(
                    question
                );


        if (
            asksOutstanding &&
            top.length
        ) {

            const rows =
                top.map(
                    (
                        row:
                            any,
                        index:
                            number
                    ) =>
                        `${index + 1}. ${
                            row.name
                            ||
                            row.customer_code
                            ||
                            "Customer"
                        } — ৳${this.money(
                            row.due
                        )}`
                );


            if (bangla) {

                return [
                    `মোট গ্রাহক পাওনা: ৳${this.money(totalDue)}`,
                    `গ্রাহকের অগ্রিম: ৳${this.money(totalAdvance)}`,
                    "",
                    "সর্বোচ্চ পাওনাদার গ্রাহক:",
                    ...rows,
                    "",
                    "তথ্যসূত্র: verified Customer Outstanding engine।",
                ].join(
                    "\n"
                );
            }


            return [
                `Total Customer Outstanding: BDT ${this.money(totalDue)}`,
                `Customer Advance: BDT ${this.money(totalAdvance)}`,
                "",
                "Top Due Customers:",
                ...rows,
                "",
                "Data source: verified Customer Outstanding engine.",
            ].join(
                "\n"
            );
        }


        const invoices =
            snapshot?.invoices
            ??
            {};

        const expenses =
            snapshot?.expenses
            ??
            {};

        const suppliers =
            snapshot?.suppliers
            ??
            {};


        if (bangla) {

            return [
                "Spectra ERP — যাচাইকৃত ব্যবসায়িক সারসংক্ষেপ",
                "",
                `সক্রিয় গ্রাহক: ${
                    snapshot
                        ?.customers
                        ?.active_customer_count
                    ??
                    0
                }`,
                `গ্রাহক পাওনা: ৳${this.money(totalDue)}`,
                `গ্রাহকের অগ্রিম: ৳${this.money(totalAdvance)}`,
                `সক্রিয় ইনভয়েস: ${invoices.count ?? 0}`,
                `রেকর্ডকৃত ইনভয়েস মোট: ৳${this.money(invoices.total)}`,
                `ব্যয়ের সংখ্যা: ${expenses.count ?? 0}`,
                `রেকর্ডকৃত মোট ব্যয়: ৳${this.money(expenses.total)}`,
                `সক্রিয় সরবরাহকারী: ${suppliers.active_suppliers ?? 0}`,
                "",
                "এই উত্তর verified Local Read-Only Analytics থেকে তৈরি।",
            ].join(
                "\n"
            );
        }


        return [
            "Spectra ERP — Read-Only Business Snapshot",
            "",
            `Active Customers: ${
                snapshot
                    ?.customers
                    ?.active_customer_count
                ??
                0
            }`,
            `Customer Outstanding: BDT ${this.money(totalDue)}`,
            `Customer Advance: BDT ${this.money(totalAdvance)}`,
            `Active Invoice Count: ${invoices.count ?? 0}`,
            `Recorded Invoice Total: BDT ${this.money(invoices.total)}`,
            `Expense Count: ${expenses.count ?? 0}`,
            `Recorded Expense Total: BDT ${this.money(expenses.total)}`,
            `Active Suppliers: ${suppliers.active_suppliers ?? 0}`,
            "",
            "OpenAI API key is not configured, so Local Read-Only Analytics mode is active.",
        ].join(
            "\n"
        );
    }


    private static shouldUseEnglish(
        question:
            string
    ): boolean {

        const englishLetters =
            question.match(
                /[A-Za-z]/g
            )?.length
            ??
            0;

        const banglaLetters =
            question.match(
                /[\u0980-\u09FF]/g
            )?.length
            ??
            0;


        return englishLetters >= 2
            &&
            englishLetters > banglaLetters;
    }


    /* ========================================================
       OPENAI RESPONSE TEXT
    ======================================================== */

    private static responseText(
        data:
            any
    ): string {

        if (
            typeof data?.output_text ===
            "string"
        ) {

            return data.output_text
                .trim();
        }


        const output =
            Array.isArray(
                data?.output
            )
                ? data.output
                : [];


        const parts:
            string[] =
            [];


        for (
            const item
            of output
        ) {

            const content =
                Array.isArray(
                    item?.content
                )
                    ? item.content
                    : [];


            for (
                const part
                of content
            ) {

                if (
                    part?.type ===
                        "output_text"
                    &&
                    typeof part?.text ===
                        "string"
                ) {

                    parts.push(
                        part.text
                    );
                }
            }
        }


        return parts
            .join(
                "\n"
            )
            .trim();
    }


    private static geminiResponseText(
        data:
            any
    ): string {

        const candidates =
            Array.isArray(
                data?.candidates
            )
                ? data.candidates
                : [];


        const parts:
            string[] =
            [];


        for (
            const candidate
            of candidates
        ) {

            const contentParts =
                Array.isArray(
                    candidate?.content?.parts
                )
                    ? candidate.content.parts
                    : [];


            for (
                const part
                of contentParts
            ) {

                if (
                    typeof part?.text ===
                    "string"
                ) {

                    parts.push(
                        part.text
                    );
                }
            }
        }


        return parts
            .join(
                "\n"
            )
            .trim();
    }


    private static async providerAnswer(
        provider:
            "OpenAI" |
            "Gemini",
        instructions:
            string,
        prompt:
            string
    ): Promise<{
        answer: string;
        model: string;
    }> {

        if (
            provider ===
            "Gemini"
        ) {

            const model =
                this.geminiModel();

            const response =
                await axios.post(
                    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
                    {
                        systemInstruction: {

                            parts: [
                                {
                                    text:
                                        instructions,
                                },
                            ],
                        },

                        contents: [
                            {
                                role:
                                    "user",

                                parts: [
                                    {
                                        text:
                                            prompt,
                                    },
                                ],
                            },
                        ],

                        generationConfig: {

                            maxOutputTokens:
                                900,

                            temperature:
                                0.45,
                        },
                    },
                    {
                        headers: {

                            "x-goog-api-key":
                                this.geminiKey(),

                            "Content-Type":
                                "application/json",
                        },

                        timeout:
                            45000,
                    }
                );

            const answer =
                this.geminiResponseText(
                    response.data
                );


            if (!answer) {

                throw new Error(
                    "Gemini returned an empty response."
                );
            }


            return {

                answer,

                model,
            };
        }


        const model =
            this.openAIModel();

        const response =
            await axios.post(
                "https://api.openai.com/v1/responses",
                {
                    model,

                    instructions,

                    input:
                        prompt,

                    store:
                        false,

                    max_output_tokens:
                        900,
                },
                {
                    headers: {

                        Authorization:
                            `Bearer ${this.openAIKey()}`,

                        "Content-Type":
                            "application/json",
                    },

                    timeout:
                        45000,
                }
            );

        const answer =
            this.responseText(
                response.data
            );


        if (!answer) {

            throw new Error(
                "OpenAI returned an empty response."
            );
        }


        return {

            answer,

            model,
        };
    }


    /* ========================================================
       ASK
    ======================================================== */

    static async ask(
        input:
            AIAskInput
    ) {

        const question =
            String(
                input?.question
                ??
                ""
            ).trim();


        if (!question) {

            return {

                success:
                    false,

                message:
                    "Question is required.",
            };
        }


        if (
            question.length >
            2000
        ) {

            return {

                success:
                    false,

                message:
                    "Question is too long. Maximum 2000 characters.",
            };
        }


        const mode:
            "erp" |
            "global" =
            input?.mode === "global"
                ? "global"
                : "erp";

        const provider =
            this.provider();

        const english =
            this.shouldUseEnglish(
                question
            );

        const localConversation =
            !provider
                ? this.localConversationAnswer(
                    question
                )
                : null;


        if (localConversation) {

            return {

                success:
                    true,

                mode:
                    mode === "global"
                        ? "Global"
                        : "Spectra ERP",

                provider:
                    "Local Conversation",

                model:
                    null,

                answer:
                    localConversation,

                read_only:
                    true,

                erp_data_used:
                    false,
            };
        }


        if (
            mode === "global"
            &&
            !provider
        ) {

            return {

                success:
                    true,

                mode:
                    "Global",

                provider:
                    "Not configured",

                model:
                    null,

                answer:
                    english
                        ? "Global mode needs an AI provider. Configure OPENAI_API_KEY or GEMINI_API_KEY on this computer, restart Spectra ERP, then ask again. Spectra ERP mode remains available for verified local business data."
                        : "Global mode ব্যবহার করতে একটি AI provider প্রয়োজন। এই কম্পিউটারে OPENAI_API_KEY অথবা GEMINI_API_KEY configure করে Spectra ERP restart করুন, তারপর আবার প্রশ্ন করুন। Verified local business data-এর জন্য Spectra ERP mode এখনই ব্যবহার করতে পারবেন।",

                read_only:
                    true,

                erp_data_used:
                    false,

                configured:
                    false,
            };
        }


        const snapshot =
            mode === "erp"
                ? this.snapshot(
                    question
                )
                : null;


        if (
            mode === "erp"
            &&
            !provider
        ) {

            return {

                success:
                    true,

                mode:
                    "Spectra ERP",

                provider:
                    "Local",

                model:
                    null,

                answer:
                    this.localAnswer(
                        question,
                        snapshot
                    ),

                read_only:
                    true,

                erp_data_used:
                    true,
            };
        }


        const history =
            Array.isArray(
                input?.history
            )
                ? input.history
                    .slice(
                        -6
                    )
                    .map(
                        item => ({

                            role:
                                item?.role ===
                                "assistant"
                                    ? "assistant"
                                    : "user",

                            content:
                                String(
                                    item?.content
                                    ??
                                    ""
                                )
                                    .slice(
                                        0,
                                        1200
                                    ),
                        })
                    )
                : [];


        const instructions =
            mode === "global"
                ? `
You are Spectra Nova, a friendly, intelligent, fast and dependable general AI assistant.

GLOBAL MODE:
- Answer questions across general knowledge, education, writing, planning, coding, business, creativity and everyday help.
- Default to clear Bengali.
- Use English only when the user's latest question is clearly predominantly English.
- For mixed-language, numeric-only or ambiguous questions, answer in Bengali.
- Be cheerful, warm, concise, professional and lightly playful when appropriate.
- Lead with the direct answer, then give short useful steps or examples when helpful.
- Never claim access to live web results, files, devices, accounts or current events unless that data is explicitly present in the conversation.
- Be transparent when information may be uncertain, time-sensitive or outside your knowledge.
- Do not invent sources, personal data, business records or actions.
- You are not receiving ERP records in Global mode. If the user asks for live Spectra ERP data, ask them to switch to Spectra ERP mode.
- For high-impact financial, legal or medical topics, give cautious general information and recommend appropriate professional verification.
`.trim()
                : `
You are Spectra Nova, the friendly, intelligent, fast and dependable Global ERP Copilot inside Spectra ERP.

SPECTRA ERP MODE — SECURITY:
- You are READ ONLY.
- You cannot create, update, approve, delete, transfer, pay, post or modify ERP records.
- Never claim that you changed ERP data.
- Never invent financial values.
- Use only the ERP snapshot supplied with this request for live company facts.
- If information is missing, clearly say it is not available in the supplied ERP data.
- Verified ERP financial values are authoritative.
- Default to clear Bengali.
- Use English only when the user's latest question is clearly predominantly English.
- For mixed-language, numeric-only or ambiguous questions, answer in Bengali.
- Be cheerful, warm, concise, professional and lightly playful when appropriate.
- Lead with the direct result, then give short actionable next steps.
- For general ERP concepts or workflows, give clearly labelled general guidance; never present it as live company data.
- Keep the answer practical and business-focused.
`.trim();


        const prompt = [
            "Recent conversation:",
            JSON.stringify(
                history
            ),
            "",
            "User question:",
            question,
            "",
            mode === "erp"
                ? "READ-ONLY ERP SNAPSHOT:"
                : "MODE:",
            mode === "erp"
                ? JSON.stringify(
                    snapshot
                )
                : "Global general-assistant mode. No ERP snapshot is attached.",
        ].join(
            "\n"
        );


        try {

            const result =
                await this.providerAnswer(
                    provider!,
                    instructions,
                    prompt
                );


            return {

                success:
                    true,

                mode:
                    mode === "global"
                        ? "Global"
                        : "Spectra ERP",

                provider:
                    provider,

                model:
                    result.model,

                answer:
                    result.answer,

                read_only:
                    true,

                erp_data_used:
                    mode === "erp",
            };

        }
        catch (
            error:
                any
        ) {

            if (
                mode === "global"
            ) {

                return {

                    success:
                        true,

                    mode:
                        "Global",

                    provider,

                    model:
                        provider === "Gemini"
                            ? this.geminiModel()
                            : this.openAIModel(),

                    answer:
                        english
                            ? `Global AI is temporarily unavailable (${provider}). Please check the internet connection or provider configuration and try again.`
                            : `Global AI সাময়িকভাবে পাওয়া যাচ্ছে না (${provider})। ইন্টারনেট সংযোগ বা provider configuration পরীক্ষা করে আবার চেষ্টা করুন।`,

                    warning:
                        "Global provider request failed.",

                    read_only:
                        true,

                    erp_data_used:
                        false,

                    provider_error:
                        String(
                            error
                                ?.response
                                ?.data
                                ?.error
                                ?.message
                            ??
                            error?.message
                            ??
                            "Global provider request failed."
                        )
                            .slice(
                                0,
                                300
                            ),
                };
            }


            const fallback =
                this.localAnswer(
                    question,
                    snapshot
                );


            return {

                success:
                    true,

                mode:
                    "Local Fallback",

                provider:
                    "Local",

                model:
                    null,

                answer:
                    fallback,

                warning:
                    `${provider} provider was unavailable. Local read-only analysis was used.`,

                read_only:
                    true,

                provider_error:
                    String(
                        error
                            ?.response
                            ?.data
                            ?.error
                            ?.message
                        ??
                        error?.message
                        ??
                        `${provider} request failed.`
                    )
                        .slice(
                            0,
                            300
                        ),
            };
        }
    }
}
