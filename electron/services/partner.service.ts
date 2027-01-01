import {
    getDb,
} from "../db/database";

import {
    SpectraNovaBirthdayService,
} from "./spectra-nova-birthday.service";


export type PartnerDocumentKind =
    | "nid"
    | "deed"
    | "other";


export type PartnerInput = {
    name?: string;
    father_name?: string | null;
    mother_name?: string | null;
    spouse_name?: string | null;
    gender?: string | null;
    marital_status?: string | null;
    nationality?: string | null;
    religion?: string | null;
    nid_no?: string | null;
    tin_no?: string | null;
    passport_no?: string | null;
    phone?: string | null;
    alternate_phone?: string | null;
    email?: string | null;
    present_address?: string | null;
    permanent_address?: string | null;
    designation?: string | null;
    ownership_percent?: number;
    profit_share_percent?: number;
    loss_share_percent?: number;
    initial_investment?: number;
    joined_date?: string | null;
    date_of_birth?: string | null;
    deed_no?: string | null;
    deed_date?: string | null;
    nominee_name?: string | null;
    nominee_relation?: string | null;
    nominee_phone?: string | null;
    nominee_nid?: string | null;
    bank_name?: string | null;
    bank_account_name?: string | null;
    bank_account_number?: string | null;
    bank_branch?: string | null;
    bank_routing_number?: string | null;
    notes?: string | null;
    is_active?: boolean | number;
};


const selectFields = `
    id,
    partner_code,
    name,
    father_name,
    mother_name,
    spouse_name,
    gender,
    marital_status,
    nationality,
    religion,
    nid_no,
    tin_no,
    passport_no,
    phone,
    alternate_phone,
    email,
    present_address,
    permanent_address,
    designation,
    ownership_percent,
    profit_share_percent,
    loss_share_percent,
    initial_investment,
    joined_date,
    date_of_birth,
    deed_no,
    deed_date,
    nominee_name,
    nominee_relation,
    nominee_phone,
    nominee_nid,
    bank_name,
    bank_account_name,
    bank_account_number,
    bank_branch,
    bank_routing_number,
    nid_document_name,
    deed_document_name,
    other_document_name,
    notes,
    is_active,
    created_at,
    updated_at
`;


export class PartnerService {

    public static ensureSchema(): void {

        SpectraNovaBirthdayService
            .ensureSchema();

        const columns = getDb()
            .prepare("PRAGMA table_info(partners)")
            .all() as Array<{ name: string }>;

        if (!columns.some(
            column => column.name === "profile_photo"
        )) {
            getDb().exec(
                "ALTER TABLE partners ADD COLUMN profile_photo TEXT"
            );
        }
    }


    private static optionalDate(
        value: unknown,
        field: string,
        allowFuture: boolean
    ): string | null {

        const text =
            String(
                value
                ??
                ""
            ).trim();


        if (!text) {
            return null;
        }


        if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
            throw new Error(
                `${field} must use YYYY-MM-DD format.`
            );
        }


        const [year, month, day] =
            text
                .split("-")
                .map(Number);

        const date =
            new Date(
                year,
                month - 1,
                day
            );

        const now =
            new Date();

        const today =
            `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;


        if (
            Number.isNaN(date.getTime())
            ||
            date.getFullYear() !== year
            ||
            date.getMonth() !== month - 1
            ||
            date.getDate() !== day
        ) {
            throw new Error(
                `${field} is not a valid date.`
            );
        }


        if (!allowFuture && text > today) {
            throw new Error(
                `${field} cannot be in the future.`
            );
        }


        return text;
    }


    private static optionalText(
        value: unknown
    ): string | null {

        const text =
            String(
                value
                ??
                ""
            ).trim();


        return text || null;
    }


    private static optionalNid(
        value: unknown,
        field: string
    ): string | null {

        const raw =
            String(
                value
                ??
                ""
            ).trim();


        if (!raw) {
            return null;
        }


        const digits =
            raw.replace(/\D/g, "");


        if (![10, 13, 17].includes(digits.length)) {
            throw new Error(
                `${field} must contain 10, 13 or 17 digits.`
            );
        }


        return digits;
    }


    private static normalize(
        input: PartnerInput,
        partial = false
    ): Record<string, unknown> {

        const source =
            input as Record<string, unknown>;

        const result:
            Record<string, unknown> =
            {};

        const has =
            (field: string) =>
                Object.prototype.hasOwnProperty.call(
                    source,
                    field
                );


        if (!partial || has("name")) {
            const name =
                String(
                    input.name
                    ??
                    ""
                ).trim();


            if (!name) {
                throw new Error(
                    "Partner name is required."
                );
            }


            result.name =
                name;
        }


        const textFields = [
            "father_name",
            "mother_name",
            "spouse_name",
            "gender",
            "marital_status",
            "nationality",
            "religion",
            "tin_no",
            "passport_no",
            "phone",
            "alternate_phone",
            "email",
            "present_address",
            "permanent_address",
            "designation",
            "deed_no",
            "nominee_name",
            "nominee_relation",
            "nominee_phone",
            "bank_name",
            "bank_account_name",
            "bank_account_number",
            "bank_branch",
            "bank_routing_number",
            "notes",
        ];


        for (const field of textFields) {
            if (!partial || has(field)) {
                result[field] =
                    this.optionalText(
                        source[field]
                    );
            }
        }


        if (!partial && !result.nationality) {
            result.nationality =
                "Bangladeshi";
        }


        if (result.email) {
            const email =
                String(result.email)
                    .toLowerCase();


            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                throw new Error(
                    "Please enter a valid email address."
                );
            }


            result.email =
                email;
        }


        if (!partial || has("nid_no")) {
            result.nid_no =
                this.optionalNid(
                    input.nid_no,
                    "NID number"
                );
        }


        if (!partial || has("nominee_nid")) {
            result.nominee_nid =
                this.optionalNid(
                    input.nominee_nid,
                    "Nominee NID"
                );
        }


        const percentFields = [
            "ownership_percent",
            "profit_share_percent",
            "loss_share_percent",
        ];


        for (const field of percentFields) {
            if (!partial || has(field)) {
                const fallback =
                    field === "ownership_percent"
                        ? 0
                        : Number(input.ownership_percent ?? 0);

                const value =
                    Number(
                        source[field]
                        ??
                        fallback
                    );


                if (
                    !Number.isFinite(value)
                    ||
                    value < 0
                    ||
                    value > 100
                ) {
                    throw new Error(
                        `${field.replace(/_/g, " ")} must be between 0 and 100.`
                    );
                }


                result[field] =
                    value;
            }
        }


        if (!partial || has("initial_investment")) {
            const value =
                Number(
                    input.initial_investment
                    ??
                    0
                );


            if (!Number.isFinite(value) || value < 0) {
                throw new Error(
                    "Initial investment must be zero or greater."
                );
            }


            result.initial_investment =
                value;
        }


        if (!partial || has("joined_date")) {
            result.joined_date =
                this.optionalDate(
                    input.joined_date,
                    "Joined date",
                    true
                );
        }


        if (!partial || has("date_of_birth")) {
            result.date_of_birth =
                this.optionalDate(
                    input.date_of_birth,
                    "Date of birth",
                    false
                );
        }


        if (!partial || has("deed_date")) {
            result.deed_date =
                this.optionalDate(
                    input.deed_date,
                    "Deed date",
                    false
                );
        }


        if (!partial || has("is_active")) {
            result.is_active =
                input.is_active === false
                ||
                Number(input.is_active) === 0
                    ? 0
                    : 1;
        }


        return result;
    }


    private static assertNidAvailable(
        nid: unknown,
        exceptId?: number
    ): void {

        if (!nid) {
            return;
        }


        const row =
            exceptId
                ? getDb()
                    .prepare(`
                        SELECT id
                        FROM partners
                        WHERE nid_no = ? AND id <> ?
                        LIMIT 1
                    `)
                    .get(nid, exceptId)
                : getDb()
                    .prepare(`
                        SELECT id
                        FROM partners
                        WHERE nid_no = ?
                        LIMIT 1
                    `)
                    .get(nid);


        if (row) {
            throw new Error(
                "Another partner already uses this NID number."
            );
        }
    }


    public static exists(
        id: number
    ): boolean {

        this.ensureSchema();


        return Boolean(
            getDb()
                .prepare(`
                    SELECT 1
                    FROM partners
                    WHERE id = ?
                    LIMIT 1
                `)
                .get(Number(id))
        );
    }


    public static list() {

        this.ensureSchema();


        return getDb()
            .prepare(`
                SELECT ${selectFields}
                FROM partners
                ORDER BY is_active DESC, name COLLATE NOCASE
            `)
            .all();
    }


    public static create(
        input: PartnerInput
    ): number {

        this.ensureSchema();

        const data =
            this.normalize(input);


        this.assertNidAvailable(
            data.nid_no
        );


        const fields =
            Object.keys(data);

        const values =
            fields.map(
                field => data[field]
            );

        const db =
            getDb();

        const createPartner =
            db.transaction(
                () => {
                    const result =
                        db.prepare(`
                            INSERT INTO partners (
                                ${fields.join(", ")},
                                created_at,
                                updated_at
                            )
                            VALUES (
                                ${fields.map(() => "?").join(", ")},
                                CURRENT_TIMESTAMP,
                                CURRENT_TIMESTAMP
                            )
                        `)
                            .run(...values);

                    const id =
                        Number(
                            result.lastInsertRowid
                        );


                    db.prepare(`
                        UPDATE partners
                        SET partner_code = 'PTR-' || printf('%06d', id)
                        WHERE id = ?
                    `)
                        .run(id);


                    return id;
                }
            );


        return createPartner();
    }


    public static update(
        id: number,
        input: PartnerInput
    ): boolean {

        this.ensureSchema();

        const partnerId =
            Number(id);


        if (!partnerId || !this.exists(partnerId)) {
            throw new Error(
                "Partner not found."
            );
        }


        const data =
            this.normalize(
                input,
                true
            );


        if (Object.prototype.hasOwnProperty.call(data, "nid_no")) {
            this.assertNidAvailable(
                data.nid_no,
                partnerId
            );
        }


        const fields =
            Object.keys(data);


        if (!fields.length) {
            return false;
        }


        const values =
            fields.map(
                field => data[field]
            );

        const result =
            getDb()
                .prepare(`
                    UPDATE partners
                    SET
                        ${fields.map(field => `${field} = ?`).join(", ")},
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ?
                `)
                .run(
                    ...values,
                    partnerId
                );


        return result.changes > 0;
    }


    public static attachDocument(
        id: number,
        kind: PartnerDocumentKind,
        name: string,
        filePath: string
    ): void {

        this.ensureSchema();

        const partnerId =
            Number(id);


        if (!partnerId || !this.exists(partnerId)) {
            throw new Error(
                "Partner not found."
            );
        }


        const columns = {
            nid: [
                "nid_document_name",
                "nid_document_path",
            ],
            deed: [
                "deed_document_name",
                "deed_document_path",
            ],
            other: [
                "other_document_name",
                "other_document_path",
            ],
        } as const;

        const [nameColumn, pathColumn] =
            columns[kind];


        getDb()
            .prepare(`
                UPDATE partners
                SET
                    ${nameColumn} = ?,
                    ${pathColumn} = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `)
            .run(
                name,
                filePath,
                partnerId
            );
    }


    public static documentPath(
        id: number,
        kind: PartnerDocumentKind
    ): string | null {

        this.ensureSchema();

        const columns = {
            nid: "nid_document_path",
            deed: "deed_document_path",
            other: "other_document_path",
        } as const;

        const column =
            columns[kind];

        const row =
            getDb()
                .prepare(`
                    SELECT ${column} AS file_path
                    FROM partners
                    WHERE id = ?
                    LIMIT 1
                `)
                .get(Number(id)) as
                | {
                    file_path: string | null;
                }
                | undefined;


        return row?.file_path
            ??
            null;
    }
}


export default PartnerService;
