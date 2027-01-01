/* ===========================================================
   AUTH
=========================================================== */

export interface AuthUser {

    id: number;

    username: string;

    password_hash: string;

    full_name: string | null;

    email: string | null;

    phone: string | null;

    role_id: number | null;

    is_active: number;

    created_at: string;

}

/* ===========================================================
   ROLE
=========================================================== */

export interface Role {

    id: number;

    name: string;

    description: string | null;

    permissions: string;

    is_active: boolean;

    created_at: string;

    updated_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreateAuthUserDto = Omit<
    AuthUser,
    | "id"
    | "created_at"
>;

export type UpdateAuthUserDto = Partial<CreateAuthUserDto>;

export type CreateRoleDto = Omit<
    Role,
    | "id"
    | "created_at"
    | "updated_at"
>;

export type UpdateRoleDto = Partial<CreateRoleDto>;
