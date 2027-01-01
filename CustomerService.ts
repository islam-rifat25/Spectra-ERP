export interface CustomerListItem {

    id: number;

    customer_code: string | null;

    name: string;

    company_name: string | null;
    contact_person: string | null;

    mobile: string | null;
    email: string | null;

    billing_address?: string | null;

    customer_type: string;

    opening_balance: number;
    opening_balance_type: string;

    credit_limit: number;

    notes?: string | null;

    is_active: number;

    created_at: string;

    total_invoices: number;

    total_billed: number;
    total_paid: number;
    total_due: number;


    created_by?: number | null;
    updated_by?: number | null;

    created_by_name?: string | null;
    updated_by_name?: string | null;
}


export interface CustomerDetails
    extends CustomerListItem {

    alternate_mobile?: string | null;

    website?: string | null;

    delivery_address?: string | null;

    area?: string | null;
    district?: string | null;
    postal_code?: string | null;

    trade_license?: string | null;
    tin_no?: string | null;
    vat_no?: string | null;
    nid?: string | null;

    default_discount?: number;

    preferred_payment_method?: string;

    assigned_sales_person?: number | null;

    tags?: string | null;

    created_by?: number | null;
    updated_by?: number | null;
}


export interface CustomerFilters {

    search?: string;

    customer_type?: string;

    is_active?: number;
}


export interface CustomerInput {

    name: string;

    company_name?: string | null;

    contact_person?: string | null;

    mobile?: string | null;

    email?: string | null;

    billing_address?: string | null;

    customer_type?: string;

    opening_balance?: number;

    opening_balance_type?: string;

    credit_limit?: number;

    notes?: string | null;

    created_by?: number | null;

    updated_by?: number | null;

    is_active?: number;
}


class CustomerService {

    async list(
        filters?: CustomerFilters
    ): Promise<CustomerListItem[]> {

        const rows =
            await window.api.customer.list(
                filters
            );

        return Array.isArray(rows)
            ? rows
            : [];
    }


    async getById(
        id: number
    ): Promise<CustomerDetails | null> {

        const result =
            await window.api.customer
                .getById(id);

        return result ?? null;
    }


    async create(
        input: CustomerInput
    ): Promise<number> {

        return await window.api.customer
            .create(input);
    }


    async update(
        id: number,
        input: CustomerInput
    ): Promise<any> {

        return await window.api.customer
            .update(
                id,
                input
            );
    }


    async delete(
        id: number
    ): Promise<any> {

        return await window.api.customer
            .delete(id);
    }


    async deactivate(
        id: number
    ): Promise<any> {

        return await window.api.customer
            .deactivate(id);
    }
}


export default new CustomerService();