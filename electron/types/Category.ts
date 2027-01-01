/* ===========================================================
   CATEGORY
=========================================================== */

export interface Category {

    id: number;

    name: string;

    description: string | null;

    status: string;

    created_at: string;

    updated_at: string;

}

/* ===========================================================
   DTOs
=========================================================== */

export type CreateCategoryDto = Omit<
    Category,
    | "id"
    | "created_at"
    | "updated_at"
>;

export type UpdateCategoryDto =
    Partial<CreateCategoryDto>;

/* ===========================================================
   SEARCH FILTERS
=========================================================== */

export interface CategorySearchFilters {

    keyword?: string;

    status?: string;

}