export type PartnerDocumentKind =
    | "nid"
    | "deed"
    | "other";


export type Partner = {
    id: number;
    partner_code: string | null;
    name: string;
    father_name: string | null;
    mother_name: string | null;
    spouse_name: string | null;
    gender: string | null;
    marital_status: string | null;
    nationality: string | null;
    religion: string | null;
    nid_no: string | null;
    tin_no: string | null;
    passport_no: string | null;
    phone: string | null;
    alternate_phone: string | null;
    email: string | null;
    present_address: string | null;
    permanent_address: string | null;
    designation: string | null;
    ownership_percent: number;
    profit_share_percent: number;
    loss_share_percent: number;
    initial_investment: number;
    joined_date: string | null;
    date_of_birth: string | null;
    deed_no: string | null;
    deed_date: string | null;
    nominee_name: string | null;
    nominee_relation: string | null;
    nominee_phone: string | null;
    nominee_nid: string | null;
    bank_name: string | null;
    bank_account_name: string | null;
    bank_account_number: string | null;
    bank_branch: string | null;
    bank_routing_number: string | null;
    nid_document_name: string | null;
    deed_document_name: string | null;
    other_document_name: string | null;
    notes: string | null;
    is_active: boolean | number;
    created_at: string | null;
    updated_at: string | null;
};


export type PartnerInput = {
    name: string;
    father_name: string | null;
    mother_name: string | null;
    spouse_name: string | null;
    gender: string | null;
    marital_status: string | null;
    nationality: string | null;
    religion: string | null;
    nid_no: string | null;
    tin_no: string | null;
    passport_no: string | null;
    phone: string | null;
    alternate_phone: string | null;
    email: string | null;
    present_address: string | null;
    permanent_address: string | null;
    designation: string | null;
    ownership_percent: number;
    profit_share_percent: number;
    loss_share_percent: number;
    initial_investment: number;
    joined_date: string | null;
    date_of_birth: string | null;
    deed_no: string | null;
    deed_date: string | null;
    nominee_name: string | null;
    nominee_relation: string | null;
    nominee_phone: string | null;
    nominee_nid: string | null;
    bank_name: string | null;
    bank_account_name: string | null;
    bank_account_number: string | null;
    bank_branch: string | null;
    bank_routing_number: string | null;
    notes: string | null;
    is_active: boolean;
};


function api() {

    const bridge =
        (window as any)
            .api
            ?.partners;


    if (!bridge) {
        throw new Error(
            "Partner API is unavailable. Restart Spectra ERP."
        );
    }


    return bridge;
}


export const PartnerService = {

    async list(): Promise<Partner[]> {

        const result =
            await api().list();


        return Array.isArray(result)
            ? result
            : [];
    },


    async create(
        input: PartnerInput
    ): Promise<number> {

        return api().create(
            input
        );
    },


    async update(
        id: number,
        input: Partial<PartnerInput>
    ): Promise<boolean> {

        return api().update(
            id,
            input
        );
    },


    async uploadDocument(
        partnerId: number,
        kind: PartnerDocumentKind,
        file: File
    ): Promise<{
        name: string;
    }> {

        if (file.size > 10 * 1024 * 1024) {
            throw new Error(
                "Partner documents must be 10 MB or smaller."
            );
        }


        const bytes =
            new Uint8Array(
                await file.arrayBuffer()
            );


        return api().uploadDocument(
            partnerId,
            kind,
            file.name,
            bytes
        );
    },


    async uploadPhoto(
        partnerId: number,
        file: File
    ): Promise<{ data_url?: string | null }> {
        const bytes = new Uint8Array(
            await file.arrayBuffer()
        );

        return api().uploadPhoto(
            partnerId,
            file.name,
            bytes
        );
    },


    async readPhoto(
        partnerId: number
    ): Promise<{ data_url?: string | null }> {
        return api().readPhoto(partnerId);
    },


    async openDocument(
        partnerId: number,
        kind: PartnerDocumentKind
    ): Promise<boolean> {

        return api().openDocument(
            partnerId,
            kind
        );
    },
};


export default PartnerService;
