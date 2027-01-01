import { getDb } from "../db/database";

import { AssetRepository } from "../repositories/AssetRepository";

import {
    Asset,
    AssetListFilters,
    AssetSummary,
    AssetStatus,
    CreateAssetDto,
    DepreciationMethod,
    DisposeAssetDto,
    UpdateAssetDto,
} from "../types/Asset";


const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;


export class AssetService {

    private repository: AssetRepository;


    constructor() {

        this.ensureSchema();
        this.repository = new AssetRepository();
    }


    private ensureSchema(): void {

        const db = getDb();

        const migrate = db.transaction(() => {

            db.exec(
                `
                CREATE TABLE IF NOT EXISTS asset_categories (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL COLLATE NOCASE UNIQUE,
                    description TEXT,
                    is_active INTEGER NOT NULL DEFAULT 1
                        CHECK (is_active IN (0, 1)),
                    created_at TEXT NOT NULL DEFAULT (datetime('now')),
                    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
                );

                CREATE TABLE IF NOT EXISTS assets (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    asset_code TEXT NOT NULL,
                    asset_name TEXT NOT NULL,
                    category_id INTEGER,
                    purchase_date TEXT NOT NULL,
                    purchase_cost REAL NOT NULL DEFAULT 0,
                    salvage_value REAL NOT NULL DEFAULT 0,
                    useful_life_years INTEGER NOT NULL DEFAULT 5,
                    depreciation_method TEXT NOT NULL DEFAULT 'Straight Line',
                    accumulated_depreciation REAL NOT NULL DEFAULT 0,
                    current_value REAL NOT NULL DEFAULT 0,
                    location TEXT,
                    serial_number TEXT,
                    supplier_id INTEGER,
                    assigned_to TEXT,
                    warranty_expiry TEXT,
                    notes TEXT,
                    disposed_date TEXT,
                    disposal_value REAL,
                    status TEXT NOT NULL DEFAULT 'Active',
                    created_by INTEGER,
                    updated_by INTEGER,
                    created_at TEXT NOT NULL DEFAULT (datetime('now')),
                    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
                `
            );

            const existingColumns =
                new Set(
                    (
                        db.prepare(
                            `PRAGMA table_info(assets)`
                        ).all() as any[]
                    ).map(
                        column => String(column.name)
                    )
                );

            const additiveColumns: Array<[
                string,
                string,
            ]> = [
                ["asset_code", "TEXT"],
                ["asset_name", "TEXT"],
                ["category_id", "INTEGER"],
                ["purchase_date", "TEXT"],
                ["purchase_cost", "REAL NOT NULL DEFAULT 0"],
                ["salvage_value", "REAL NOT NULL DEFAULT 0"],
                ["useful_life_years", "INTEGER NOT NULL DEFAULT 5"],
                ["depreciation_method", "TEXT NOT NULL DEFAULT 'Straight Line'"],
                ["accumulated_depreciation", "REAL NOT NULL DEFAULT 0"],
                ["current_value", "REAL NOT NULL DEFAULT 0"],
                ["location", "TEXT"],
                ["serial_number", "TEXT"],
                ["supplier_id", "INTEGER"],
                ["assigned_to", "TEXT"],
                ["warranty_expiry", "TEXT"],
                ["notes", "TEXT"],
                ["disposed_date", "TEXT"],
                ["disposal_value", "REAL"],
                ["status", "TEXT NOT NULL DEFAULT 'Active'"],
                ["created_by", "INTEGER"],
                ["updated_by", "INTEGER"],
                ["created_at", "TEXT"],
                ["updated_at", "TEXT"],
            ];

            for (
                const [columnName, definition]
                of additiveColumns
            ) {

                if (existingColumns.has(columnName)) {
                    continue;
                }

                db.exec(
                    `ALTER TABLE assets ADD COLUMN ${columnName} ${definition}`
                );
            }

            const genericCategoryTable =
                db.prepare(
                    `
                    SELECT 1 AS found
                    FROM sqlite_master
                    WHERE type = 'table'
                      AND name = 'categories'
                    LIMIT 1
                    `
                ).get() as any;

            if (genericCategoryTable?.found) {

                const genericColumns =
                    new Set(
                        (
                            db.prepare(
                                `PRAGMA table_info(categories)`
                            ).all() as any[]
                        ).map(
                            column => String(column.name)
                        )
                    );

                if (
                    genericColumns.has("id")
                    &&
                    genericColumns.has("name")
                ) {

                    db.exec(
                        `
                        INSERT OR IGNORE INTO asset_categories
                        (
                            id,
                            name,
                            description,
                            is_active
                        )
                        SELECT
                            id,
                            name,
                            'Imported from the existing category register',
                            1
                        FROM categories
                        WHERE name IS NOT NULL
                          AND TRIM(name) <> ''
                        `
                    );
                }
            }

            const categoryCount =
                Number(
                    (
                        db.prepare(
                            `
                            SELECT COUNT(*) AS total
                            FROM asset_categories
                            `
                        ).get() as any
                    )?.total
                    ??
                    0
                );

            if (categoryCount === 0) {

                const insertCategory =
                    db.prepare(
                        `
                        INSERT INTO asset_categories
                        (
                            name,
                            description
                        )
                        VALUES (?, ?)
                        `
                    );

                const defaults = [
                    ["Machinery & Equipment", "Production and CNC machinery"],
                    ["Tools", "Workshop and operational tools"],
                    ["Furniture & Fixtures", "Furniture, fixtures and fittings"],
                    ["Computer & IT", "Computers, networking and electronics"],
                    ["Vehicles", "Company transport and vehicles"],
                    ["Office Equipment", "Office appliances and equipment"],
                    ["Land & Building", "Land, building and improvements"],
                    ["Other", "Unclassified fixed assets"],
                ];

                for (const [name, description] of defaults) {
                    insertCategory.run(name, description);
                }
            }

            db.exec(
                `
                UPDATE assets
                SET
                    asset_code = COALESCE(
                        NULLIF(TRIM(asset_code), ''),
                        'AST-' || printf('%06d', id)
                    ),
                    asset_name = COALESCE(
                        NULLIF(TRIM(asset_name), ''),
                        'Unnamed Asset'
                    ),
                    purchase_date = COALESCE(
                        NULLIF(TRIM(purchase_date), ''),
                        date('now')
                    ),
                    purchase_cost = COALESCE(purchase_cost, 0),
                    salvage_value = COALESCE(salvage_value, 0),
                    useful_life_years = CASE
                        WHEN COALESCE(useful_life_years, 0) <= 0 THEN 5
                        ELSE useful_life_years
                    END,
                    depreciation_method = CASE
                        WHEN depreciation_method = 'Declining Balance'
                            THEN 'Declining Balance'
                        ELSE 'Straight Line'
                    END,
                    accumulated_depreciation = COALESCE(accumulated_depreciation, 0),
                    current_value = COALESCE(current_value, purchase_cost, 0),
                    status = CASE
                        WHEN status IN ('Active', 'Inactive', 'Disposed')
                            THEN status
                        ELSE 'Active'
                    END,
                    created_at = COALESCE(created_at, datetime('now')),
                    updated_at = COALESCE(updated_at, datetime('now'))
                `
            );

            db.exec(
                `
                CREATE INDEX IF NOT EXISTS
                    idx_assets_code
                ON assets(asset_code);

                CREATE INDEX IF NOT EXISTS
                    idx_assets_name
                ON assets(asset_name);

                CREATE INDEX IF NOT EXISTS
                    idx_assets_category
                ON assets(category_id);

                CREATE INDEX IF NOT EXISTS
                    idx_assets_status
                ON assets(status);

                CREATE INDEX IF NOT EXISTS
                    idx_assets_purchase_date
                ON assets(purchase_date);
                `
            );
        });

        migrate();
    }


    private text(
        value: unknown,
        maximum = 500
    ): string {

        return String(value ?? "")
            .trim()
            .slice(0, maximum);
    }


    private number(
        value: unknown
    ): number {

        const parsed = Number(value);

        return Number.isFinite(parsed)
            ? parsed
            : 0;
    }


    private date(
        value: unknown,
        field: string,
        required = false
    ): string | null {

        const text = this.text(value, 10);

        if (!text && !required) {
            return null;
        }

        if (
            !ISO_DATE.test(text)
            ||
            Number.isNaN(
                new Date(`${text}T00:00:00`).getTime()
            )
        ) {

            throw new Error(`${field} must be a valid YYYY-MM-DD date.`);
        }

        return text;
    }


    private status(
        value: unknown
    ): AssetStatus {

        const normalized = this.text(value, 20);

        if (
            normalized === "Active"
            ||
            normalized === "Inactive"
            ||
            normalized === "Disposed"
        ) {

            return normalized;
        }

        return "Active";
    }


    private method(
        value: unknown
    ): DepreciationMethod {

        return value === "Declining Balance"
            ? "Declining Balance"
            : "Straight Line";
    }


    private depreciation(
        input: {
            purchase_date: string;
            purchase_cost: number;
            salvage_value: number;
            useful_life_years: number;
            depreciation_method: DepreciationMethod;
            disposed_date?: string | null;
        }
    ) {

        const purchaseCost =
            Math.max(0, this.number(input.purchase_cost));

        const salvageValue =
            Math.min(
                purchaseCost,
                Math.max(0, this.number(input.salvage_value))
            );

        const usefulLife =
            Math.min(
                100,
                Math.max(
                    1,
                    Math.floor(this.number(input.useful_life_years))
                )
            );

        const start =
            new Date(`${input.purchase_date}T00:00:00`);

        const endDate =
            input.disposed_date
                ? new Date(`${input.disposed_date}T00:00:00`)
                : new Date();

        const ageYears =
            Math.max(
                0,
                (endDate.getTime() - start.getTime())
                /
                31_557_600_000
            );

        const depreciable =
            Math.max(0, purchaseCost - salvageValue);

        let currentValue = purchaseCost;

        if (
            input.depreciation_method ===
            "Declining Balance"
        ) {

            const rate =
                Math.min(1, 2 / usefulLife);

            currentValue =
                Math.max(
                    salvageValue,
                    purchaseCost
                    *
                    Math.pow(
                        Math.max(0, 1 - rate),
                        ageYears
                    )
                );
        }
        else {

            const annual =
                depreciable / usefulLife;

            currentValue =
                Math.max(
                    salvageValue,
                    purchaseCost
                    -
                    annual
                    *
                    Math.min(ageYears, usefulLife)
                );
        }

        const accumulated =
            Math.min(
                depreciable,
                Math.max(0, purchaseCost - currentValue)
            );

        return {
            accumulated_depreciation:
                Math.round(accumulated * 100) / 100,
            current_value:
                Math.round(currentValue * 100) / 100,
        };
    }


    private normalizeCreate(
        data: CreateAssetDto,
        userId?: number | null,
        exceptId?: number
    ) {

        const assetName =
            this.text(data.asset_name, 200);

        if (!assetName) {
            throw new Error("Asset name is required.");
        }

        const categoryId =
            Math.floor(this.number(data.category_id));

        if (
            categoryId <= 0
            ||
            !this.repository.categoryExists(categoryId)
        ) {
            throw new Error("A valid asset category is required.");
        }

        const purchaseDate =
            this.date(
                data.purchase_date,
                "Purchase date",
                true
            )!;

        const purchaseCost =
            this.number(data.purchase_cost);

        const salvageValue =
            this.number(data.salvage_value ?? 0);

        const usefulLife =
            Math.floor(
                this.number(data.useful_life_years ?? 5)
            );

        if (purchaseCost < 0) {
            throw new Error("Purchase cost cannot be negative.");
        }

        if (
            salvageValue < 0
            ||
            salvageValue > purchaseCost
        ) {
            throw new Error("Salvage value must be between 0 and purchase cost.");
        }

        if (
            usefulLife < 1
            ||
            usefulLife > 100
        ) {
            throw new Error("Useful life must be between 1 and 100 years.");
        }

        const assetCode =
            this.text(data.asset_code, 40)
            ||
            this.repository.nextCode();

        if (
            this.repository.codeExists(
                assetCode,
                exceptId
            )
        ) {
            throw new Error("Asset code already exists.");
        }

        const serialNumber =
            this.text(data.serial_number, 120)
            ||
            null;

        if (
            serialNumber
            &&
            this.repository.serialExists(
                serialNumber,
                exceptId
            )
        ) {
            throw new Error("Serial number already exists.");
        }

        const depreciationMethod =
            this.method(data.depreciation_method);

        const editableStatus =
            this.status(data.status);

        if (editableStatus === "Disposed") {
            throw new Error(
                "Use the confirmed disposal action to dispose an asset."
            );
        }

        const calculated =
            this.depreciation({
                purchase_date: purchaseDate,
                purchase_cost: purchaseCost,
                salvage_value: salvageValue,
                useful_life_years: usefulLife,
                depreciation_method: depreciationMethod,
            });

        return {
            asset_code: assetCode,
            asset_name: assetName,
            category_id: categoryId,
            purchase_date: purchaseDate,
            purchase_cost: purchaseCost,
            salvage_value: salvageValue,
            useful_life_years: usefulLife,
            depreciation_method: depreciationMethod,
            accumulated_depreciation:
                calculated.accumulated_depreciation,
            current_value:
                calculated.current_value,
            location:
                this.text(data.location, 200) || undefined,
            serial_number:
                serialNumber || undefined,
            supplier_id:
                Number(data.supplier_id) > 0
                    ? Number(data.supplier_id)
                    : null,
            assigned_to:
                this.text(data.assigned_to, 200) || undefined,
            warranty_expiry:
                this.date(
                    data.warranty_expiry,
                    "Warranty expiry"
                ) || undefined,
            notes:
                this.text(data.notes, 2000) || undefined,
            status:
                editableStatus,
            created_by:
                userId ?? null,
        };
    }


    private calculatedAsset(
        asset: Asset
    ): Asset {

        const calculated =
            this.depreciation({
                purchase_date: asset.purchase_date,
                purchase_cost: asset.purchase_cost,
                salvage_value: asset.salvage_value,
                useful_life_years: asset.useful_life_years,
                depreciation_method: asset.depreciation_method,
                disposed_date: asset.disposed_date,
            });

        return {
            ...asset,
            ...calculated,
            calculated_as_of:
                asset.disposed_date
                ??
                new Date().toISOString().slice(0, 10),
        };
    }


    nextCode() {

        return {
            success: true,
            code: this.repository.nextCode(),
        };
    }


    create(
        data: CreateAssetDto,
        userId?: number | null
    ) {

        const normalized =
            this.normalizeCreate(data, userId);

        const id =
            this.repository.create(normalized);

        return {
            success: true,
            id,
            asset: this.getById(id).asset,
        };
    }


    update(
        id: number,
        data: UpdateAssetDto,
        userId?: number | null
    ) {

        const existing =
            this.repository.findById(id);

        if (!existing) {
            throw new Error("Asset was not found.");
        }

        if (existing.status === "Disposed") {
            throw new Error("Disposed assets cannot be edited.");
        }

        const merged =
            this.normalizeCreate(
                {
                    asset_code:
                        data.asset_code
                        ??
                        existing.asset_code,
                    asset_name:
                        data.asset_name
                        ??
                        existing.asset_name,
                    category_id:
                        data.category_id
                        ??
                        Number(existing.category_id),
                    purchase_date:
                        data.purchase_date
                        ??
                        existing.purchase_date,
                    purchase_cost:
                        data.purchase_cost
                        ??
                        existing.purchase_cost,
                    salvage_value:
                        data.salvage_value
                        ??
                        existing.salvage_value,
                    useful_life_years:
                        data.useful_life_years
                        ??
                        existing.useful_life_years,
                    depreciation_method:
                        data.depreciation_method
                        ??
                        existing.depreciation_method,
                    location:
                        data.location
                        ??
                        existing.location
                        ??
                        undefined,
                    serial_number:
                        data.serial_number
                        ??
                        existing.serial_number
                        ??
                        undefined,
                    supplier_id:
                        data.supplier_id
                        ??
                        existing.supplier_id,
                    assigned_to:
                        data.assigned_to
                        ??
                        existing.assigned_to
                        ??
                        undefined,
                    warranty_expiry:
                        data.warranty_expiry
                        ??
                        existing.warranty_expiry
                        ??
                        undefined,
                    notes:
                        data.notes
                        ??
                        existing.notes
                        ??
                        undefined,
                    status:
                        data.status
                        ??
                        existing.status,
                },
                userId,
                id
            );

        const updated =
            this.repository.update(
                id,
                {
                    ...merged,
                    updated_by: userId ?? null,
                }
            );

        return {
            success: updated,
            asset: updated
                ? this.getById(id).asset
                : null,
        };
    }


    deactivate(
        id: number,
        userId?: number | null
    ) {

        return {
            success:
                this.repository.deactivate(
                    id,
                    userId
                ),
        };
    }


    delete(
        id: number,
        userId?: number | null
    ) {

        return this.deactivate(id, userId);
    }


    dispose(
        data: DisposeAssetDto,
        userId?: number | null
    ) {

        const id = Math.floor(this.number(data.id));
        const existing = this.repository.findById(id);

        if (!existing) {
            throw new Error("Asset was not found.");
        }

        if (existing.status === "Disposed") {
            throw new Error("Asset is already disposed.");
        }

        const disposedDate =
            this.date(
                data.disposed_date,
                "Disposed date",
                true
            )!;

        if (disposedDate < existing.purchase_date) {
            throw new Error("Disposed date cannot be before the purchase date.");
        }

        if (disposedDate > new Date().toISOString().slice(0, 10)) {
            throw new Error("Disposed date cannot be in the future.");
        }

        const disposalValue =
            this.number(data.disposal_value);

        if (disposalValue < 0) {
            throw new Error("Disposal value cannot be negative.");
        }

        const success =
            this.repository.dispose({
                id,
                disposed_date: disposedDate,
                disposal_value: disposalValue,
                note: this.text(data.note, 1000) || undefined,
                updated_by: userId ?? null,
            });

        return {
            success,
            asset: success
                ? this.getById(id).asset
                : null,
        };
    }


    getById(
        id: number
    ) {

        const asset =
            this.repository.findById(id);

        return {
            success: Boolean(asset),
            asset: asset
                ? this.calculatedAsset(asset)
                : null,
        };
    }


    list(
        filters: AssetListFilters = {}
    ) {

        return {
            success: true,
            assets:
                this.repository
                    .findAll(filters)
                    .map(
                        asset => this.calculatedAsset(asset)
                    ),
        };
    }


    search(
        keyword: string
    ) {

        return this.list({ keyword });
    }


    categories() {

        return {
            success: true,
            categories:
                this.repository.listCategories(),
        };
    }


    createCategory(
        input: {
            name?: string;
            description?: string;
        }
    ) {

        const name = this.text(input?.name, 120);

        if (!name) {
            throw new Error("Category name is required.");
        }

        const id =
            this.repository.createCategory(
                name,
                this.text(input?.description, 500) || null
            );

        return {
            success: true,
            id,
            categories:
                this.repository.listCategories(),
        };
    }


    summary(): {
        success: true;
        summary: AssetSummary;
    } {

        const assets =
            this.repository
                .findAll()
                .map(
                    asset => this.calculatedAsset(asset)
                );

        const includedValueAssets =
            assets.filter(
                asset => asset.status !== "Disposed"
            );

        const categoryMap =
            new Map<string, AssetSummary["by_category"][number]>();

        for (const asset of includedValueAssets) {

            const key =
                String(asset.category_id ?? "none");

            const current =
                categoryMap.get(key)
                ??
                {
                    category_id: asset.category_id,
                    category_name:
                        asset.category_name
                        ||
                        "Uncategorised",
                    asset_count: 0,
                    current_value: 0,
                };

            current.asset_count += 1;
            current.current_value +=
                this.number(asset.current_value);

            categoryMap.set(key, current);
        }

        const moneySum =
            (
                rows: Asset[],
                field:
                    "purchase_cost"
                    |
                    "current_value"
                    |
                    "accumulated_depreciation"
            ) =>
                Math.round(
                    rows.reduce(
                        (total, asset) =>
                            total
                            +
                            this.number(asset[field]),
                        0
                    )
                    *
                    100
                )
                /
                100;

        return {
            success: true,
            summary: {
                total_assets: assets.length,
                active_assets:
                    assets.filter(
                        asset => asset.status === "Active"
                    ).length,
                inactive_assets:
                    assets.filter(
                        asset => asset.status === "Inactive"
                    ).length,
                disposed_assets:
                    assets.filter(
                        asset => asset.status === "Disposed"
                    ).length,
                total_purchase_cost:
                    moneySum(
                        includedValueAssets,
                        "purchase_cost"
                    ),
                total_current_value:
                    moneySum(
                        includedValueAssets,
                        "current_value"
                    ),
                total_accumulated_depreciation:
                    moneySum(
                        includedValueAssets,
                        "accumulated_depreciation"
                    ),
                by_category:
                    Array.from(categoryMap.values())
                        .map(
                            row => ({
                                ...row,
                                current_value:
                                    Math.round(
                                        row.current_value * 100
                                    ) / 100,
                            })
                        )
                        .sort(
                            (a, b) =>
                                b.current_value
                                -
                                a.current_value
                        ),
            },
        };
    }
}
