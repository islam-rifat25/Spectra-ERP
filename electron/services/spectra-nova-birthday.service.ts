import {
    getDb,
} from "../db/database";


type AuthUserLike = {
    id: number;
    full_name?: string | null;
    email?: string | null;
    phone?: string | null;
};


type BirthdayPerson = {
    id: number;
    name: string;
    source: "Employee" | "Partner";
    is_current_user: boolean;
};


export class SpectraNovaBirthdayService {

    private static hasColumn(
        table: string,
        column: string
    ): boolean {

        const rows =
            getDb()
                .prepare(
                    `PRAGMA table_info("${table}")`
                )
                .all() as Array<{
                    name: string;
                }>;


        return rows.some(
            row => String(row.name) === column
        );
    }


    public static ensureSchema(): void {

        const db =
            getDb();

        const needsPartnerCode =
            !this.hasColumn(
                "partners",
                "partner_code"
            );

        const needsProfitShare =
            !this.hasColumn(
                "partners",
                "profit_share_percent"
            );

        const needsLossShare =
            !this.hasColumn(
                "partners",
                "loss_share_percent"
            );


        db.exec(`
            CREATE TABLE IF NOT EXISTS partners (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                partner_code TEXT,
                name TEXT NOT NULL,
                father_name TEXT,
                mother_name TEXT,
                spouse_name TEXT,
                gender TEXT,
                marital_status TEXT,
                nationality TEXT,
                religion TEXT,
                nid_no TEXT,
                tin_no TEXT,
                passport_no TEXT,
                phone TEXT,
                alternate_phone TEXT,
                email TEXT,
                present_address TEXT,
                permanent_address TEXT,
                designation TEXT,
                ownership_percent REAL NOT NULL DEFAULT 0,
                profit_share_percent REAL NOT NULL DEFAULT 0,
                loss_share_percent REAL NOT NULL DEFAULT 0,
                initial_investment REAL NOT NULL DEFAULT 0,
                joined_date TEXT,
                date_of_birth TEXT,
                deed_no TEXT,
                deed_date TEXT,
                nominee_name TEXT,
                nominee_relation TEXT,
                nominee_phone TEXT,
                nominee_nid TEXT,
                bank_name TEXT,
                bank_account_name TEXT,
                bank_account_number TEXT,
                bank_branch TEXT,
                bank_routing_number TEXT,
                nid_document_name TEXT,
                nid_document_path TEXT,
                deed_document_name TEXT,
                deed_document_path TEXT,
                other_document_name TEXT,
                other_document_path TEXT,
                notes TEXT,
                is_active INTEGER NOT NULL DEFAULT 1
                    CHECK(is_active IN (0,1)),
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        `);


        if (
            !this.hasColumn(
                "employees",
                "date_of_birth"
            )
        ) {

            db.exec(
                "ALTER TABLE employees ADD COLUMN date_of_birth TEXT"
            );
        }


        if (
            !this.hasColumn(
                "partners",
                "date_of_birth"
            )
        ) {

            db.exec(
                "ALTER TABLE partners ADD COLUMN date_of_birth TEXT"
            );
        }


        const partnerColumns: Array<[
            string,
            string,
        ]> = [
            ["partner_code", "TEXT"],
            ["father_name", "TEXT"],
            ["mother_name", "TEXT"],
            ["spouse_name", "TEXT"],
            ["gender", "TEXT"],
            ["marital_status", "TEXT"],
            ["nationality", "TEXT"],
            ["religion", "TEXT"],
            ["nid_no", "TEXT"],
            ["tin_no", "TEXT"],
            ["passport_no", "TEXT"],
            ["alternate_phone", "TEXT"],
            ["present_address", "TEXT"],
            ["permanent_address", "TEXT"],
            ["designation", "TEXT"],
            ["profit_share_percent", "REAL NOT NULL DEFAULT 0"],
            ["loss_share_percent", "REAL NOT NULL DEFAULT 0"],
            ["deed_no", "TEXT"],
            ["deed_date", "TEXT"],
            ["nominee_name", "TEXT"],
            ["nominee_relation", "TEXT"],
            ["nominee_phone", "TEXT"],
            ["nominee_nid", "TEXT"],
            ["bank_name", "TEXT"],
            ["bank_account_name", "TEXT"],
            ["bank_account_number", "TEXT"],
            ["bank_branch", "TEXT"],
            ["bank_routing_number", "TEXT"],
            ["nid_document_name", "TEXT"],
            ["nid_document_path", "TEXT"],
            ["deed_document_name", "TEXT"],
            ["deed_document_path", "TEXT"],
            ["other_document_name", "TEXT"],
            ["other_document_path", "TEXT"],
            ["notes", "TEXT"],
            ["created_at", "TEXT"],
            ["updated_at", "TEXT"],
        ];


        for (const [column, definition] of partnerColumns) {
            if (!this.hasColumn("partners", column)) {
                db.exec(
                    `ALTER TABLE partners ADD COLUMN ${column} ${definition}`
                );
            }
        }


        db.exec(`
            UPDATE partners
            SET partner_code = 'PTR-' || printf('%06d', id)
            WHERE partner_code IS NULL OR trim(partner_code) = '';

            UPDATE partners
            SET nationality = 'Bangladeshi'
            WHERE nationality IS NULL OR trim(nationality) = '';

            UPDATE partners
            SET created_at = CURRENT_TIMESTAMP
            WHERE created_at IS NULL OR trim(created_at) = '';

            UPDATE partners
            SET updated_at = CURRENT_TIMESTAMP
            WHERE updated_at IS NULL OR trim(updated_at) = '';
        `);


        if (needsProfitShare) {
            db.exec(`
                UPDATE partners
                SET profit_share_percent = ownership_percent
            `);
        }


        if (needsLossShare) {
            db.exec(`
                UPDATE partners
                SET loss_share_percent = ownership_percent
            `);
        }


        if (needsPartnerCode) {
            db.exec(`
                UPDATE partners
                SET partner_code = 'PTR-' || printf('%06d', id)
            `);
        }


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_employees_date_of_birth
            ON employees(date_of_birth);

            CREATE INDEX IF NOT EXISTS
                idx_partners_date_of_birth
            ON partners(date_of_birth);

            CREATE UNIQUE INDEX IF NOT EXISTS
                idx_partners_partner_code_unique
            ON partners(partner_code)
            WHERE partner_code IS NOT NULL
              AND trim(partner_code) <> '';

            CREATE UNIQUE INDEX IF NOT EXISTS
                idx_partners_nid_no_unique
            ON partners(nid_no)
            WHERE nid_no IS NOT NULL
              AND trim(nid_no) <> '';
        `);
    }


    private static normalizePhone(
        value: unknown
    ): string {

        return String(
            value
            ??
            ""
        ).replace(
            /\D/g,
            ""
        );
    }


    private static normalizeEmail(
        value: unknown
    ): string {

        return String(
            value
            ??
            ""
        ).trim().toLowerCase();
    }


    private static currentEmployeeId(
        userId: number
    ): number | null {

        const row =
            getDb()
                .prepare(`
                    SELECT employee_id
                    FROM employee_user_links
                    WHERE user_id = ?
                    LIMIT 1
                `)
                .get(
                    userId
                ) as
                | {
                    employee_id: number;
                }
                | undefined;


        return row
            ? Number(row.employee_id)
            : null;
    }


    public static today(
        user: AuthUserLike
    ) {

        this.ensureSchema();

        const now =
            new Date();

        const monthDay =
            `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        const employeeId =
            this.currentEmployeeId(
                Number(user.id)
            );

        const userEmail =
            this.normalizeEmail(
                user.email
            );

        const userPhone =
            this.normalizePhone(
                user.phone
            );

        const employeeRows =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        full_name AS name,
                        email,
                        mobile
                    FROM employees
                    WHERE is_active = 1
                      AND date_of_birth IS NOT NULL
                      AND trim(date_of_birth) <> ''
                      AND substr(date_of_birth, 6, 5) = ?
                    ORDER BY full_name COLLATE NOCASE
                `)
                .all(
                    monthDay
                ) as Array<{
                    id: number;
                    name: string;
                    email: string | null;
                    mobile: string | null;
                }>;

        const partnerRows =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        name,
                        email,
                        phone
                    FROM partners
                    WHERE is_active = 1
                      AND date_of_birth IS NOT NULL
                      AND trim(date_of_birth) <> ''
                      AND substr(date_of_birth, 6, 5) = ?
                    ORDER BY name COLLATE NOCASE
                `)
                .all(
                    monthDay
                ) as Array<{
                    id: number;
                    name: string;
                    email: string | null;
                    phone: string | null;
                }>;

        const birthdays: BirthdayPerson[] = [
            ...employeeRows.map(
                row => ({
                    id:
                        Number(row.id),

                    name:
                        String(row.name),

                    source:
                        "Employee" as const,

                    is_current_user:
                        Number(row.id) === employeeId
                        ||
                        Boolean(
                            userEmail
                            &&
                            this.normalizeEmail(row.email) === userEmail
                        )
                        ||
                        Boolean(
                            userPhone
                            &&
                            this.normalizePhone(row.mobile) === userPhone
                        ),
                })
            ),

            ...partnerRows.map(
                row => ({
                    id:
                        Number(row.id),

                    name:
                        String(row.name),

                    source:
                        "Partner" as const,

                    is_current_user:
                        Boolean(
                            userEmail
                            &&
                            this.normalizeEmail(row.email) === userEmail
                        )
                        ||
                        Boolean(
                            userPhone
                            &&
                            this.normalizePhone(row.phone) === userPhone
                        ),
                })
            ),
        ];


        return {
            success:
                true,

            date:
                `${now.getFullYear()}-${monthDay}`,

            birthdays,

            privacy:
                "Names only; full dates of birth are not exposed to the renderer.",
        };
    }
}


export default SpectraNovaBirthdayService;
