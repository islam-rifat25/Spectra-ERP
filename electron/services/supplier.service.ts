import { AccountingCoreService } from "./accounting-core.service";
/* SPECTRA SUPPLIER MANAGEMENT V1 */

import {
    getDb,
} from "../db/database";


export interface SupplierRow {

    id: number;

    supplier_code: string;

    name: string;

    company_name: string | null;
    contact_person: string | null;

    mobile: string | null;
    alternate_mobile: string | null;

    email: string | null;
    website: string | null;

    billing_address: string | null;
    pickup_address: string | null;

    area: string | null;
    district: string | null;
    postal_code: string | null;

    supplier_type: string;

    trade_license: string | null;
    tin_no: string | null;
    vat_no: string | null;
    nid: string | null;

    opening_balance: number;
    opening_balance_type: string;

    credit_limit: number;

    preferred_payment_method: string;

    bank_name: string | null;
    bank_account_name: string | null;
    bank_account_number: string | null;
    bank_branch: string | null;

    notes: string | null;
    tags: string | null;

    is_active: number;

    created_by: number | null;
    updated_by: number | null;

    created_at: string;
    updated_at: string;

    created_by_name?: string | null;
    updated_by_name?: string | null;
}


export interface SupplierFilters {

    search?: string;

    supplier_type?: string;

    is_active?: number;
}


const SUPPLIER_TYPES =
    new Set([
        "Manufacturer",
        "Wholesaler",
        "Distributor",
        "Importer",
        "Local Supplier",
        "Service Provider",
    ]);


const PAYMENT_METHODS =
    new Set([
        "Cash",
        "Bank",
        "Mobile Banking",
        "Cheque",
    ]);


function text(
    value:
        unknown
): string | null {

    const result =
        String(
            value ??
            ""
        ).trim();


    return result
        ? result
        : null;
}


function numberValue(
    value:
        unknown,
    fallback =
        0
): number {

    const result =
        Number(
            value
        );


    return Number.isFinite(
        result
    )
        ? result
        : fallback;
}


function supplierType(
    value:
        unknown
): string {

    const result =
        String(
            value ??
            ""
        ).trim();


    return SUPPLIER_TYPES
        .has(
            result
        )
            ? result
            : "Local Supplier";
}


function paymentMethod(
    value:
        unknown
): string {

    const result =
        String(
            value ??
            ""
        ).trim();


    return PAYMENT_METHODS
        .has(
            result
        )
            ? result
            : "Cash";
}


function balanceType(
    value:
        unknown
): string {

    return String(
        value ??
        ""
    ).trim() ===
        "Advance"
            ? "Advance"
            : "Payable";
}


export class SupplierService {

    private static db() {

        return getDb();
    }


    /* ========================================================
       LIST / SEARCH
    ======================================================== */

    static search(
        filters:
            SupplierFilters = {}
    ): SupplierRow[] {

        let sql = `
            SELECT
                s.*,

                creator.full_name
                    AS created_by_name,

                editor.full_name
                    AS updated_by_name

            FROM suppliers s

            LEFT JOIN users creator
                ON creator.id =
                    s.created_by

            LEFT JOIN users editor
                ON editor.id =
                    s.updated_by

            WHERE 1 = 1
        `;


        const params:
            any[] =
            [];


        const keyword =
            String(
                filters.search ??
                ""
            ).trim();


        if (keyword) {

            sql += `
                AND
                (
                    s.supplier_code LIKE ?
                    OR
                    s.name LIKE ?
                    OR
                    s.company_name LIKE ?
                    OR
                    s.contact_person LIKE ?
                    OR
                    s.mobile LIKE ?
                    OR
                    s.email LIKE ?
                )
            `;


            const value =
                `%${keyword}%`;


            params.push(
                value,
                value,
                value,
                value,
                value,
                value
            );
        }


        const type =
            String(
                filters.supplier_type ??
                ""
            ).trim();


        if (type) {

            sql += `
                AND
                    s.supplier_type = ?
            `;

            params.push(
                type
            );
        }


        if (
            filters.is_active !==
                undefined
            &&
            filters.is_active !==
                null
        ) {

            sql += `
                AND
                    s.is_active = ?
            `;

            params.push(
                Number(
                    filters.is_active
                )
                    ? 1
                    : 0
            );
        }


        sql += `
            ORDER BY
                s.name COLLATE NOCASE ASC,
                s.id ASC
        `;


        return this.db()
            .prepare(
                sql
            )
            .all(
                ...params
            ) as SupplierRow[];
    }


    static getAll():
        SupplierRow[] {

        return this.search(
            {}
        );
    }


    static getById(
        id:
            number
    ): SupplierRow | null {

        const row =
            this.db()
                .prepare(`
                    SELECT
                        s.*,

                        creator.full_name
                            AS created_by_name,

                        editor.full_name
                            AS updated_by_name

                    FROM suppliers s

                    LEFT JOIN users creator
                        ON creator.id =
                            s.created_by

                    LEFT JOIN users editor
                        ON editor.id =
                            s.updated_by

                    WHERE
                        s.id = ?

                    LIMIT 1
                `)
                .get(
                    Number(
                        id
                    )
                ) as
                    SupplierRow |
                    undefined;


        return row ??
            null;
    }


    /* ========================================================
       CREATE
    ======================================================== */

    static create(
        payload:
            any,
        actorId:
            number | null
    ): number {
        /* SPECTRA_OPENING_SUPPLIER_WRITERS_V6B3A */

        const __v6b3aDb =
            this.db();


        const __v6b3aRun =
            __v6b3aDb.transaction(
                () => {


            const name =
                String(
                    payload?.name ??
                    ""
                ).trim();


            if (!name) {

                throw new Error(
                    "Supplier name is required."
                );
            }


            const next =
                this.db()
                    .prepare(`
                        SELECT
                            COALESCE(
                                MAX(id),
                                0
                            ) + 1
                                AS next_id

                        FROM suppliers
                    `)
                    .get() as {
                        next_id:
                            number;
                    };


            const supplierCode =
                text(
                    payload?.supplier_code
                )
                ??
                `SUP-${String(
                    Number(
                        next.next_id
                    )
                ).padStart(
                    5,
                    "0"
                )}`;


            const statement =
                this.db()
                    .prepare(`
                        INSERT INTO suppliers
                        (
                            supplier_code,

                            name,

                            company_name,
                            contact_person,

                            mobile,
                            alternate_mobile,

                            email,
                            website,

                            billing_address,
                            pickup_address,

                            area,
                            district,
                            postal_code,

                            supplier_type,

                            trade_license,
                            tin_no,
                            vat_no,
                            nid,

                            opening_balance,
                            opening_balance_type,

                            credit_limit,

                            preferred_payment_method,

                            bank_name,
                            bank_account_name,
                            bank_account_number,
                            bank_branch,

                            notes,
                            tags,

                            is_active,

                            created_by,
                            updated_by
                        )
                        VALUES
                        (
                            @supplier_code,

                            @name,

                            @company_name,
                            @contact_person,

                            @mobile,
                            @alternate_mobile,

                            @email,
                            @website,

                            @billing_address,
                            @pickup_address,

                            @area,
                            @district,
                            @postal_code,

                            @supplier_type,

                            @trade_license,
                            @tin_no,
                            @vat_no,
                            @nid,

                            @opening_balance,
                            @opening_balance_type,

                            @credit_limit,

                            @preferred_payment_method,

                            @bank_name,
                            @bank_account_name,
                            @bank_account_number,
                            @bank_branch,

                            @notes,
                            @tags,

                            1,

                            @created_by,
                            @updated_by
                        )
                    `);


            const result =
                statement.run({

                    supplier_code:
                        supplierCode,

                    name,

                    company_name:
                        text(
                            payload?.company_name
                        ),

                    contact_person:
                        text(
                            payload?.contact_person
                        ),

                    mobile:
                        text(
                            payload?.mobile
                        ),

                    alternate_mobile:
                        text(
                            payload?.alternate_mobile
                        ),

                    email:
                        text(
                            payload?.email
                        ),

                    website:
                        text(
                            payload?.website
                        ),

                    billing_address:
                        text(
                            payload?.billing_address
                        ),

                    pickup_address:
                        text(
                            payload?.pickup_address
                        ),

                    area:
                        text(
                            payload?.area
                        ),

                    district:
                        text(
                            payload?.district
                        ),

                    postal_code:
                        text(
                            payload?.postal_code
                        ),

                    supplier_type:
                        supplierType(
                            payload?.supplier_type
                        ),

                    trade_license:
                        text(
                            payload?.trade_license
                        ),

                    tin_no:
                        text(
                            payload?.tin_no
                        ),

                    vat_no:
                        text(
                            payload?.vat_no
                        ),

                    nid:
                        text(
                            payload?.nid
                        ),

                    opening_balance:
                        Math.max(
                            0,
                            numberValue(
                                payload?.opening_balance
                            )
                        ),

                    opening_balance_type:
                        balanceType(
                            payload?.opening_balance_type
                        ),

                    credit_limit:
                        Math.max(
                            0,
                            numberValue(
                                payload?.credit_limit
                            )
                        ),

                    preferred_payment_method:
                        paymentMethod(
                            payload?.preferred_payment_method
                        ),

                    bank_name:
                        text(
                            payload?.bank_name
                        ),

                    bank_account_name:
                        text(
                            payload?.bank_account_name
                        ),

                    bank_account_number:
                        text(
                            payload?.bank_account_number
                        ),

                    bank_branch:
                        text(
                            payload?.bank_branch
                        ),

                    notes:
                        text(
                            payload?.notes
                        ),

                    tags:
                        text(
                            payload?.tags
                        ),

                    created_by:
                        actorId,

                    updated_by:
                        actorId,
                });


            const __v6b3aSupplierId =
                    Number(
                        result.lastInsertRowid
                    );


                AccountingCoreService
                    .syncOpeningSupplierSource(
                        __v6b3aSupplierId
                    );


                return __v6b3aSupplierId;
        
                }
            );


        return __v6b3aRun();
    }


    /* ========================================================
       UPDATE
    ======================================================== */

    static update(
        id:
            number,
        payload:
            any,
        actorId:
            number | null
    ): boolean {
        /* SPECTRA_OPENING_SUPPLIER_WRITERS_V6B3A */

        const __v6b3aDb =
            this.db();


        const __v6b3aRun =
            __v6b3aDb.transaction(
                () => {


            const existing =
                this.getById(
                    Number(
                        id
                    )
                );


            if (!existing) {

                throw new Error(
                    "Supplier was not found."
                );
            }


            const name =
                String(
                    payload?.name ??
                    existing.name ??
                    ""
                ).trim();


            if (!name) {

                throw new Error(
                    "Supplier name is required."
                );
            }


            const result =
                this.db()
                    .prepare(`
                        UPDATE suppliers

                        SET
                            name =
                                @name,

                            company_name =
                                @company_name,

                            contact_person =
                                @contact_person,

                            mobile =
                                @mobile,

                            alternate_mobile =
                                @alternate_mobile,

                            email =
                                @email,

                            website =
                                @website,

                            billing_address =
                                @billing_address,

                            pickup_address =
                                @pickup_address,

                            area =
                                @area,

                            district =
                                @district,

                            postal_code =
                                @postal_code,

                            supplier_type =
                                @supplier_type,

                            trade_license =
                                @trade_license,

                            tin_no =
                                @tin_no,

                            vat_no =
                                @vat_no,

                            nid =
                                @nid,

                            opening_balance =
                                @opening_balance,

                            opening_balance_type =
                                @opening_balance_type,

                            credit_limit =
                                @credit_limit,

                            preferred_payment_method =
                                @preferred_payment_method,

                            bank_name =
                                @bank_name,

                            bank_account_name =
                                @bank_account_name,

                            bank_account_number =
                                @bank_account_number,

                            bank_branch =
                                @bank_branch,

                            notes =
                                @notes,

                            tags =
                                @tags,

                            updated_by =
                                @updated_by,

                            updated_at =
                                CURRENT_TIMESTAMP

                        WHERE
                            id =
                                @id
                    `)
                    .run({

                        id:
                            existing.id,

                        name,

                        company_name:
                            text(
                                payload?.company_name
                                ??
                                existing.company_name
                            ),

                        contact_person:
                            text(
                                payload?.contact_person
                                ??
                                existing.contact_person
                            ),

                        mobile:
                            text(
                                payload?.mobile
                                ??
                                existing.mobile
                            ),

                        alternate_mobile:
                            text(
                                payload?.alternate_mobile
                                ??
                                existing.alternate_mobile
                            ),

                        email:
                            text(
                                payload?.email
                                ??
                                existing.email
                            ),

                        website:
                            text(
                                payload?.website
                                ??
                                existing.website
                            ),

                        billing_address:
                            text(
                                payload?.billing_address
                                ??
                                existing.billing_address
                            ),

                        pickup_address:
                            text(
                                payload?.pickup_address
                                ??
                                existing.pickup_address
                            ),

                        area:
                            text(
                                payload?.area
                                ??
                                existing.area
                            ),

                        district:
                            text(
                                payload?.district
                                ??
                                existing.district
                            ),

                        postal_code:
                            text(
                                payload?.postal_code
                                ??
                                existing.postal_code
                            ),

                        supplier_type:
                            supplierType(
                                payload?.supplier_type
                                ??
                                existing.supplier_type
                            ),

                        trade_license:
                            text(
                                payload?.trade_license
                                ??
                                existing.trade_license
                            ),

                        tin_no:
                            text(
                                payload?.tin_no
                                ??
                                existing.tin_no
                            ),

                        vat_no:
                            text(
                                payload?.vat_no
                                ??
                                existing.vat_no
                            ),

                        nid:
                            text(
                                payload?.nid
                                ??
                                existing.nid
                            ),

                        opening_balance:
                            Math.max(
                                0,
                                numberValue(
                                    payload?.opening_balance,
                                    existing.opening_balance
                                )
                            ),

                        opening_balance_type:
                            balanceType(
                                payload?.opening_balance_type
                                ??
                                existing.opening_balance_type
                            ),

                        credit_limit:
                            Math.max(
                                0,
                                numberValue(
                                    payload?.credit_limit,
                                    existing.credit_limit
                                )
                            ),

                        preferred_payment_method:
                            paymentMethod(
                                payload?.preferred_payment_method
                                ??
                                existing.preferred_payment_method
                            ),

                        bank_name:
                            text(
                                payload?.bank_name
                                ??
                                existing.bank_name
                            ),

                        bank_account_name:
                            text(
                                payload?.bank_account_name
                                ??
                                existing.bank_account_name
                            ),

                        bank_account_number:
                            text(
                                payload?.bank_account_number
                                ??
                                existing.bank_account_number
                            ),

                        bank_branch:
                            text(
                                payload?.bank_branch
                                ??
                                existing.bank_branch
                            ),

                        notes:
                            text(
                                payload?.notes
                                ??
                                existing.notes
                            ),

                        tags:
                            text(
                                payload?.tags
                                ??
                                existing.tags
                            ),

                        updated_by:
                            actorId,
                    });


            const __v6b3aChanged =
                    result.changes >
                    0;


                if (
                    __v6b3aChanged
                ) {

                    AccountingCoreService
                        .syncOpeningSupplierSource(
                            id
                        );
                }


                return __v6b3aChanged;
        
                }
            );


        return __v6b3aRun();
    }


    /* ========================================================
       SOFT DELETE / DEACTIVATE
    ======================================================== */

    static deactivate(
        id:
            number,
        actorId:
            number | null
    ): boolean {

        const result =
            this.db()
                .prepare(`
                    UPDATE suppliers

                    SET
                        is_active = 0,

                        updated_by = ?,

                        updated_at =
                            CURRENT_TIMESTAMP

                    WHERE
                        id = ?
                `)
                .run(
                    actorId,
                    Number(
                        id
                    )
                );


        return result.changes >
            0;
    }


    static reactivate(
        id:
            number,
        actorId:
            number | null
    ): boolean {

        const result =
            this.db()
                .prepare(`
                    UPDATE suppliers

                    SET
                        is_active = 1,

                        updated_by = ?,

                        updated_at =
                            CURRENT_TIMESTAMP

                    WHERE
                        id = ?
                `)
                .run(
                    actorId,
                    Number(
                        id
                    )
                );


        return result.changes >
            0;
    }
}