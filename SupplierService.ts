/* SPECTRA SUPPLIER MANAGEMENT V1 */

export interface SupplierListItem {

    id: number;

    supplier_code: string;

    name: string;

    company_name: string | null;
    contact_person: string | null;

    mobile: string | null;
    alternate_mobile?: string | null;

    email: string | null;
    website?: string | null;

    billing_address?: string | null;
    pickup_address?: string | null;

    area?: string | null;
    district?: string | null;
    postal_code?: string | null;

    supplier_type: string;

    trade_license?: string | null;
    tin_no?: string | null;
    vat_no?: string | null;
    nid?: string | null;

    opening_balance: number;
    opening_balance_type: string;

    credit_limit: number;

    preferred_payment_method: string;

    bank_name?: string | null;
    bank_account_name?: string | null;
    bank_account_number?: string | null;
    bank_branch?: string | null;

    notes?: string | null;
    tags?: string | null;

    is_active: number;

    created_by?: number | null;
    updated_by?: number | null;

    created_by_name?: string | null;
    updated_by_name?: string | null;

    created_at: string;
    updated_at: string;
}


export interface SupplierFilters {

    search?: string;

    supplier_type?: string;

    is_active?: number;
}


export interface SupplierInput {

    name: string;

    company_name?: string | null;

    contact_person?: string | null;

    mobile?: string | null;

    alternate_mobile?: string | null;

    email?: string | null;

    website?: string | null;

    billing_address?: string | null;

    pickup_address?: string | null;

    area?: string | null;

    district?: string | null;

    postal_code?: string | null;

    supplier_type?: string;

    trade_license?: string | null;

    tin_no?: string | null;

    vat_no?: string | null;

    nid?: string | null;

    opening_balance?: number;

    opening_balance_type?: string;

    credit_limit?: number;

    preferred_payment_method?: string;

    bank_name?: string | null;

    bank_account_name?: string | null;

    bank_account_number?: string | null;

    bank_branch?: string | null;

    notes?: string | null;

    tags?: string | null;
}


interface SupplierBridgeApi {
    list(
        filters?: SupplierFilters
    ): Promise<SupplierListItem[]>;

    getById(
        id: number
    ): Promise<SupplierListItem | null>;

    create(
        input: SupplierInput
    ): Promise<any>;

    update(
        id: number,
        input: SupplierInput
    ): Promise<any>;

    deactivate(
        id: number
    ): Promise<any>;

    reactivate(
        id: number
    ): Promise<any>;
}

function getSupplierApi(): SupplierBridgeApi {
    const supplierApi = (
        window.api as typeof window.api & {
            supplier?: SupplierBridgeApi;
        }
    ).supplier;

    if (!supplierApi) {
        throw new Error(
            "Supplier API is unavailable. Restart Spectra ERP."
        );
    }

    return supplierApi;
}


class SupplierService {

    async list(
        filters?:
            SupplierFilters
    ): Promise<SupplierListItem[]> {

        const rows =
            await getSupplierApi()
                .list(
                    filters
                );


        return Array.isArray(
            rows
        )
            ? rows
            : [];
    }


    async getById(
        id:
            number
    ): Promise<SupplierListItem | null> {

        const result =
            await getSupplierApi()
                .getById(
                    id
                );


        return result ??
            null;
    }


    async create(
        input:
            SupplierInput
    ): Promise<any> {

        return await getSupplierApi()
            .create(
                input
            );
    }


    async update(
        id:
            number,
        input:
            SupplierInput
    ): Promise<any> {

        return await getSupplierApi()
            .update(
                id,
                input
            );
    }


    async deactivate(
        id:
            number
    ): Promise<any> {

        return await getSupplierApi()
            .deactivate(
                id
            );
    }


    async reactivate(
        id:
            number
    ): Promise<any> {

        return await getSupplierApi()
            .reactivate(
                id
            );
    }
}


export default new SupplierService();