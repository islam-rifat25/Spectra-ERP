import { app } from "electron";
import fs from "node:fs";
import path from "node:path";

import { getDb } from "../db/database";


export interface BusinessDocumentRequirement {
    key: string;
    title: string;
    applicability: string;
    requirement: "Required" | "Conditional";
}


const REQUIREMENTS:
    BusinessDocumentRequirement[] = [
        {
            key: "trade_license",
            title: "Trade License",
            applicability: "All operating businesses; renew as required",
            requirement: "Required",
        },
        {
            key: "owner_nid_passport",
            title: "Owner / authorised applicant NID or Passport",
            applicability: "Identity of proprietor or authorised applicant",
            requirement: "Required",
        },
        {
            key: "business_address_proof",
            title: "Business address ownership / rent proof",
            applicability: "Office, shop, factory or operating address",
            requirement: "Required",
        },
        {
            key: "etin_certificate",
            title: "e-TIN Certificate",
            applicability: "Tax identity and return compliance",
            requirement: "Required",
        },
        {
            key: "partnership_deed",
            title: "Partnership Deed",
            applicability: "Partnership businesses only",
            requirement: "Conditional",
        },
        {
            key: "incorporation_certificate",
            title: "Certificate of Incorporation / Registration",
            applicability: "Company or registered entity only",
            requirement: "Conditional",
        },
        {
            key: "memorandum_articles",
            title: "Memorandum & Articles of Association",
            applicability: "Company structure only",
            requirement: "Conditional",
        },
        {
            key: "bin_vat_certificate",
            title: "BIN / VAT Registration Certificate",
            applicability: "When VAT law, turnover or activity requires it",
            requirement: "Conditional",
        },
        {
            key: "fire_license",
            title: "Fire License",
            applicability: "Factory or regulated premises",
            requirement: "Conditional",
        },
        {
            key: "environmental_clearance",
            title: "Environmental Clearance Certificate",
            applicability: "Industrial or environmentally regulated activity",
            requirement: "Conditional",
        },
        {
            key: "factory_noc",
            title: "Local authority NOC",
            applicability: "Factory / industrial establishment when required",
            requirement: "Conditional",
        },
        {
            key: "factory_layout",
            title: "Factory layout plan",
            applicability: "Factory / industrial establishment",
            requirement: "Conditional",
        },
        {
            key: "machinery_list",
            title: "Machinery list",
            applicability: "Factory / manufacturing business",
            requirement: "Conditional",
        },
        {
            key: "tax_return_acknowledgement",
            title: "Income Tax Return Acknowledgement",
            applicability: "Renewal, banking or authority request",
            requirement: "Conditional",
        },
        {
            key: "import_registration",
            title: "Import Registration Certificate (IRC)",
            applicability: "Import activity only",
            requirement: "Conditional",
        },
        {
            key: "export_registration",
            title: "Export Registration Certificate (ERC)",
            applicability: "Export activity only",
            requirement: "Conditional",
        },
    ];


const ALLOWED_EXTENSIONS = new Set([
    ".pdf", ".png", ".jpg", ".jpeg", ".webp",
    ".doc", ".docx", ".xls", ".xlsx",
]);


const MAX_DOCUMENT_BYTES =
    10 * 1024 * 1024;


function ensureColumn(
    name: string,
    definition: string
): void {
    const db = getDb();
    const columns = db.prepare(
        "PRAGMA table_info(company_documents)"
    ).all() as Array<{ name: string }>;

    if (!columns.some(column => column.name === name)) {
        db.exec(
            `ALTER TABLE company_documents ADD COLUMN ${name} ${definition}`
        );
    }
}


function documentsRoot(): string {
    return path.resolve(
        app.getPath("userData"),
        "company-documents"
    );
}


function trustedDocumentPath(
    filePath: string
): string {
    const root = documentsRoot();
    const resolved = path.resolve(filePath);

    if (
        resolved !== root
        && !resolved.startsWith(`${root}${path.sep}`)
    ) {
        throw new Error(
            "The stored business-document path is not trusted."
        );
    }

    return resolved;
}


export class BusinessDocumentService {
    public static ensureSchema(): void {
        const db = getDb();

        db.exec(`
            CREATE TABLE IF NOT EXISTS company_documents
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                file_path TEXT NOT NULL DEFAULT '',
                document_type TEXT,
                uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP,
                document_number TEXT,
                description TEXT,
                issue_date TEXT,
                expiry_date TEXT
            )
        `);

        ensureColumn("requirement_key", "TEXT");
        ensureColumn("applicability", "TEXT");
        ensureColumn("is_required", "INTEGER NOT NULL DEFAULT 0");
        ensureColumn("file_name", "TEXT");
        ensureColumn("updated_at", "TEXT");
        ensureColumn("uploaded_by", "INTEGER");

        db.exec(`
            CREATE UNIQUE INDEX IF NOT EXISTS
                idx_company_documents_requirement_key
            ON company_documents(requirement_key)
            WHERE requirement_key IS NOT NULL
        `);

        const insert = db.prepare(`
            INSERT OR IGNORE INTO company_documents
            (
                title,
                file_path,
                document_type,
                description,
                requirement_key,
                applicability,
                is_required,
                updated_at
            )
            VALUES (?, '', 'requirement', ?, ?, ?, ?, datetime('now'))
        `);

        const update = db.prepare(`
            UPDATE company_documents
            SET title = ?,
                description = ?,
                applicability = ?,
                is_required = ?
            WHERE requirement_key = ?
        `);

        const seed = db.transaction(() => {
            for (const item of REQUIREMENTS) {
                insert.run(
                    item.title,
                    item.requirement,
                    item.key,
                    item.applicability,
                    item.requirement === "Required" ? 1 : 0
                );

                update.run(
                    item.title,
                    item.requirement,
                    item.applicability,
                    item.requirement === "Required" ? 1 : 0,
                    item.key
                );
            }
        });

        seed();
    }


    public static list(): any[] {
        this.ensureSchema();

        return getDb().prepare(`
            SELECT
                id,
                requirement_key,
                title,
                applicability,
                CASE WHEN is_required = 1
                    THEN 'Required'
                    ELSE 'Conditional'
                END AS requirement,
                document_number,
                issue_date,
                expiry_date,
                file_name,
                uploaded_at,
                updated_at,
                CASE WHEN TRIM(COALESCE(file_path, '')) <> ''
                    THEN 1
                    ELSE 0
                END AS uploaded
            FROM company_documents
            WHERE requirement_key IS NOT NULL
            ORDER BY is_required DESC, title COLLATE NOCASE
        `).all();
    }


    public static upload(
        key: string,
        fileName: string,
        data: Uint8Array,
        metadata: {
            document_number?: string;
            issue_date?: string;
            expiry_date?: string;
        },
        userId: number
    ): any {
        this.ensureSchema();

        const requirementKey = String(key ?? "").trim();
        const existing = getDb().prepare(`
            SELECT id
            FROM company_documents
            WHERE requirement_key = ?
            LIMIT 1
        `).get(requirementKey) as { id: number } | undefined;

        if (!existing) {
            throw new Error("Unknown business-document requirement.");
        }

        const bytes = Buffer.from(data);

        if (!bytes.byteLength) {
            throw new Error("The selected document is empty.");
        }

        if (bytes.byteLength > MAX_DOCUMENT_BYTES) {
            throw new Error(
                "Business documents must be 10 MB or smaller."
            );
        }

        const safeName = path.basename(
            String(fileName || "document")
        ).replace(/[^a-zA-Z0-9._ -]/g, "_");
        const extension = path.extname(safeName).toLowerCase();

        if (!ALLOWED_EXTENSIONS.has(extension)) {
            throw new Error(
                "Use PDF, image, Word or Excel documents."
            );
        }

        const directory = path.join(
            documentsRoot(),
            requirementKey
        );
        fs.mkdirSync(directory, { recursive: true });

        const target = path.join(
            directory,
            `${Date.now()}-${safeName}`
        );
        fs.writeFileSync(target, bytes, {
            flag: "wx",
            mode: 0o600,
        });

        getDb().prepare(`
            UPDATE company_documents
            SET file_path = ?,
                file_name = ?,
                document_number = NULLIF(?, ''),
                issue_date = NULLIF(?, ''),
                expiry_date = NULLIF(?, ''),
                uploaded_at = datetime('now'),
                updated_at = datetime('now'),
                uploaded_by = ?
            WHERE requirement_key = ?
        `).run(
            target,
            safeName,
            String(metadata?.document_number ?? "").trim(),
            String(metadata?.issue_date ?? "").trim(),
            String(metadata?.expiry_date ?? "").trim(),
            userId,
            requirementKey
        );

        return this.list().find(
            item => item.requirement_key === requirementKey
        );
    }


    public static pathFor(key: string): string {
        const row = getDb().prepare(`
            SELECT file_path
            FROM company_documents
            WHERE requirement_key = ?
            LIMIT 1
        `).get(String(key ?? "").trim()) as {
            file_path?: string;
        } | undefined;

        const filePath = String(row?.file_path ?? "").trim();

        if (!filePath) {
            throw new Error(
                "No file has been uploaded for this document."
            );
        }

        const resolved = trustedDocumentPath(filePath);

        if (!fs.existsSync(resolved)) {
            throw new Error(
                "The uploaded business document could not be found."
            );
        }

        return resolved;
    }
}
