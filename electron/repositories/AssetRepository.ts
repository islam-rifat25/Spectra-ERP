import { BaseRepository } from "./BaseRepository";

import {
    Asset,
    AssetCategory,
    AssetListFilters,
    CreateAssetDto,
    DisposeAssetDto,
    UpdateAssetDto,
} from "../types/Asset";


export class AssetRepository extends BaseRepository {

    public nextCode(): string {

        const row =
            this.queryOne<{
                next_id: number;
            }>(
                `
                SELECT
                    COALESCE(MAX(id), 0) + 1 AS next_id
                FROM assets
                `
            );

        return `AST-${String(row?.next_id ?? 1).padStart(6, "0")}`;
    }


    public codeExists(
        code: string,
        exceptId?: number
    ): boolean {

        const row =
            this.queryOne<{
                found: number;
            }>(
                `
                SELECT 1 AS found
                FROM assets
                WHERE LOWER(asset_code) = LOWER(?)
                  AND (? IS NULL OR id <> ?)
                LIMIT 1
                `,
                [
                    code,
                    exceptId ?? null,
                    exceptId ?? null,
                ]
            );

        return Boolean(row?.found);
    }


    public serialExists(
        serialNumber: string,
        exceptId?: number
    ): boolean {

        const row =
            this.queryOne<{
                found: number;
            }>(
                `
                SELECT 1 AS found
                FROM assets
                WHERE LOWER(serial_number) = LOWER(?)
                  AND (? IS NULL OR id <> ?)
                LIMIT 1
                `,
                [
                    serialNumber,
                    exceptId ?? null,
                    exceptId ?? null,
                ]
            );

        return Boolean(row?.found);
    }


    public categoryExists(
        id: number
    ): boolean {

        const row =
            this.queryOne<{
                found: number;
            }>(
                `
                SELECT 1 AS found
                FROM asset_categories
                WHERE id = ?
                  AND is_active = 1
                LIMIT 1
                `,
                [id]
            );

        return Boolean(row?.found);
    }


    public create(
        asset: CreateAssetDto & {
            asset_code: string;
            accumulated_depreciation: number;
            current_value: number;
        }
    ): number {

        const result =
            this.execute(
                `
                INSERT INTO assets
                (
                    asset_code,
                    asset_name,
                    category_id,
                    purchase_date,
                    purchase_cost,
                    salvage_value,
                    useful_life_years,
                    depreciation_method,
                    accumulated_depreciation,
                    current_value,
                    location,
                    serial_number,
                    supplier_id,
                    assigned_to,
                    warranty_expiry,
                    notes,
                    status,
                    created_by,
                    updated_by
                )
                VALUES
                (
                    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?, ?, ?, ?
                )
                `,
                [
                    asset.asset_code,
                    asset.asset_name,
                    asset.category_id,
                    asset.purchase_date,
                    asset.purchase_cost,
                    asset.salvage_value ?? 0,
                    asset.useful_life_years ?? 5,
                    asset.depreciation_method ?? "Straight Line",
                    asset.accumulated_depreciation,
                    asset.current_value,
                    asset.location ?? null,
                    asset.serial_number ?? null,
                    asset.supplier_id ?? null,
                    asset.assigned_to ?? null,
                    asset.warranty_expiry ?? null,
                    asset.notes ?? null,
                    asset.status ?? "Active",
                    asset.created_by ?? null,
                    asset.created_by ?? null,
                ]
            );

        return Number(result.lastInsertRowid);
    }


    public update(
        id: number,
        asset: UpdateAssetDto & {
            accumulated_depreciation?: number;
            current_value?: number;
        }
    ): boolean {

        const result =
            this.execute(
                `
                UPDATE assets
                SET
                    asset_code = COALESCE(?, asset_code),
                    asset_name = COALESCE(?, asset_name),
                    category_id = COALESCE(?, category_id),
                    purchase_date = COALESCE(?, purchase_date),
                    purchase_cost = COALESCE(?, purchase_cost),
                    salvage_value = COALESCE(?, salvage_value),
                    useful_life_years = COALESCE(?, useful_life_years),
                    depreciation_method = COALESCE(?, depreciation_method),
                    accumulated_depreciation = COALESCE(?, accumulated_depreciation),
                    current_value = COALESCE(?, current_value),
                    location = COALESCE(?, location),
                    serial_number = COALESCE(?, serial_number),
                    supplier_id = COALESCE(?, supplier_id),
                    assigned_to = COALESCE(?, assigned_to),
                    warranty_expiry = COALESCE(?, warranty_expiry),
                    notes = COALESCE(?, notes),
                    status = COALESCE(?, status),
                    updated_by = COALESCE(?, updated_by),
                    updated_at = datetime('now')
                WHERE id = ?
                `,
                [
                    asset.asset_code ?? null,
                    asset.asset_name ?? null,
                    asset.category_id ?? null,
                    asset.purchase_date ?? null,
                    asset.purchase_cost ?? null,
                    asset.salvage_value ?? null,
                    asset.useful_life_years ?? null,
                    asset.depreciation_method ?? null,
                    asset.accumulated_depreciation ?? null,
                    asset.current_value ?? null,
                    asset.location ?? null,
                    asset.serial_number ?? null,
                    asset.supplier_id ?? null,
                    asset.assigned_to ?? null,
                    asset.warranty_expiry ?? null,
                    asset.notes ?? null,
                    asset.status ?? null,
                    asset.updated_by ?? null,
                    id,
                ]
            );

        return result.changes > 0;
    }


    public deactivate(
        id: number,
        updatedBy?: number | null
    ): boolean {

        const result =
            this.execute(
                `
                UPDATE assets
                SET
                    status = 'Inactive',
                    updated_by = COALESCE(?, updated_by),
                    updated_at = datetime('now')
                WHERE id = ?
                  AND status <> 'Disposed'
                `,
                [
                    updatedBy ?? null,
                    id,
                ]
            );

        return result.changes > 0;
    }


    public dispose(
        input: DisposeAssetDto
    ): boolean {

        const result =
            this.execute(
                `
                UPDATE assets
                SET
                    status = 'Disposed',
                    disposed_date = ?,
                    disposal_value = ?,
                    notes = CASE
                        WHEN ? IS NULL OR TRIM(?) = ''
                            THEN notes
                        WHEN notes IS NULL OR TRIM(notes) = ''
                            THEN ?
                        ELSE notes || char(10) || ?
                    END,
                    updated_by = COALESCE(?, updated_by),
                    updated_at = datetime('now')
                WHERE id = ?
                  AND status <> 'Disposed'
                `,
                [
                    input.disposed_date,
                    input.disposal_value,
                    input.note ?? null,
                    input.note ?? null,
                    input.note ?? null,
                    input.note ?? null,
                    input.updated_by ?? null,
                    input.id,
                ]
            );

        return result.changes > 0;
    }


    public findById(
        id: number
    ): Asset | undefined {

        return this.queryOne<Asset>(
            `
            SELECT
                a.*,
                c.name AS category_name
            FROM assets a
            LEFT JOIN asset_categories c
                ON c.id = a.category_id
            WHERE a.id = ?
            `,
            [id]
        );
    }


    public findAll(
        filters: AssetListFilters = {}
    ): Asset[] {

        const where: string[] = [];
        const parameters: any[] = [];

        const keyword =
            String(filters.keyword ?? "").trim();

        if (keyword) {

            const value = `%${keyword}%`;

            where.push(
                `(
                    a.asset_code LIKE ?
                    OR a.asset_name LIKE ?
                    OR a.serial_number LIKE ?
                    OR a.location LIKE ?
                    OR a.assigned_to LIKE ?
                    OR c.name LIKE ?
                )`
            );

            parameters.push(
                value,
                value,
                value,
                value,
                value,
                value
            );
        }

        if (
            filters.status
            &&
            filters.status !== "All"
        ) {

            where.push("a.status = ?");
            parameters.push(filters.status);
        }

        if (
            Number(filters.category_id) > 0
        ) {

            where.push("a.category_id = ?");
            parameters.push(Number(filters.category_id));
        }

        const whereSql =
            where.length
                ? `WHERE ${where.join(" AND ")}`
                : "";

        return this.queryAll<Asset>(
            `
            SELECT
                a.*,
                c.name AS category_name
            FROM assets a
            LEFT JOIN asset_categories c
                ON c.id = a.category_id
            ${whereSql}
            ORDER BY
                CASE a.status
                    WHEN 'Active' THEN 0
                    WHEN 'Inactive' THEN 1
                    ELSE 2
                END,
                a.asset_name COLLATE NOCASE ASC
            `,
            parameters
        );
    }


    public listCategories(): AssetCategory[] {

        return this.queryAll<AssetCategory>(
            `
            SELECT *
            FROM asset_categories
            WHERE is_active = 1
            ORDER BY name COLLATE NOCASE ASC
            `
        );
    }


    public createCategory(
        name: string,
        description?: string | null
    ): number {

        const existing =
            this.queryOne<AssetCategory>(
                `
                SELECT *
                FROM asset_categories
                WHERE LOWER(name) = LOWER(?)
                LIMIT 1
                `,
                [name]
            );

        if (existing) {

            if (!existing.is_active) {

                this.execute(
                    `
                    UPDATE asset_categories
                    SET
                        is_active = 1,
                        description = COALESCE(?, description),
                        updated_at = datetime('now')
                    WHERE id = ?
                    `,
                    [
                        description ?? null,
                        existing.id,
                    ]
                );
            }

            return Number(existing.id);
        }

        const result =
            this.execute(
                `
                INSERT INTO asset_categories
                (
                    name,
                    description
                )
                VALUES (?, ?)
                `,
                [
                    name,
                    description ?? null,
                ]
            );

        return Number(result.lastInsertRowid);
    }
}
