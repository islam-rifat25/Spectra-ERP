export type AssetStatus =
    | "Active"
    | "Inactive"
    | "Disposed";


export type DepreciationMethod =
    | "Straight Line"
    | "Declining Balance";


export interface AssetCategory {

    id: number;

    name: string;

    description: string | null;

    is_active: number;

    created_at: string;

    updated_at: string;
}


export interface Asset {

    id: number;

    asset_code: string;

    asset_name: string;

    category_id: number | null;

    category_name?: string | null;

    purchase_date: string;

    purchase_cost: number;

    salvage_value: number;

    useful_life_years: number;

    depreciation_method: DepreciationMethod;

    accumulated_depreciation: number;

    current_value: number;

    location: string | null;

    serial_number: string | null;

    supplier_id: number | null;

    assigned_to: string | null;

    warranty_expiry: string | null;

    notes: string | null;

    disposed_date: string | null;

    disposal_value: number | null;

    status: AssetStatus;

    created_by: number | null;

    updated_by: number | null;

    created_at: string;

    updated_at: string;

    calculated_as_of?: string;
}


export type CreateAssetDto = {

    asset_code?: string;

    asset_name: string;

    category_id: number;

    purchase_date: string;

    purchase_cost: number;

    salvage_value?: number;

    useful_life_years?: number;

    depreciation_method?: DepreciationMethod;

    location?: string;

    serial_number?: string;

    supplier_id?: number | null;

    assigned_to?: string;

    warranty_expiry?: string;

    notes?: string;

    status?: AssetStatus;

    created_by?: number | null;
};


export type UpdateAssetDto =
    Partial<CreateAssetDto> & {

        updated_by?: number | null;
    };


export interface AssetListFilters {

    keyword?: string;

    status?: AssetStatus | "All";

    category_id?: number | null;
}


export interface AssetSummary {

    total_assets: number;

    active_assets: number;

    inactive_assets: number;

    disposed_assets: number;

    total_purchase_cost: number;

    total_current_value: number;

    total_accumulated_depreciation: number;

    by_category: Array<{

        category_id: number | null;

        category_name: string;

        asset_count: number;

        current_value: number;
    }>;
}


export interface DisposeAssetDto {

    id: number;

    disposed_date: string;

    disposal_value: number;

    note?: string;

    updated_by?: number | null;
}
