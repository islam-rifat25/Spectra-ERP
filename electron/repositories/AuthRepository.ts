import bcrypt from "bcryptjs";

import {
    getDb,
} from "../db/database";


export type ApprovalStatus =
    | "Pending"
    | "Approved"
    | "Rejected";


export interface AuthUser {

    id: number;

    username: string;

    password_hash: string;

    full_name: string | null;

    email: string | null;

    phone: string | null;

    profile_photo?: string | null;

    role_id: number | null;

    role_name?: string | null;

    designation: string | null;

    is_active: number;

    approval_status:
        ApprovalStatus | null;

    approved_by: number | null;

    approved_at: string | null;

    rejected_at: string | null;

    rejection_reason: string | null;

    created_at: string;
}


export interface SignupDto {

    full_name: string;

    username: string;

    email?: string;

    phone?: string;

    password: string;
}


export interface PendingSignup {

    id: number;

    username: string;

    full_name: string | null;

    email: string | null;

    phone: string | null;

    approval_status: string;

    created_at: string;
}


export interface AssignableRole {

    id: number;

    name: string;
}


export class AuthRepository {

    private db() {
        return getDb();
    }


    /* ========================================================
       AUDIT
    ======================================================== */

    private writeAudit(
        userId: number | null,
        module: string,
        action: string,
        details: string
    ): void {

        const database =
            this.db();

        const columns =
            database
                .prepare(
                    "PRAGMA table_info(audit_logs)"
                )
                .all() as Array<{
                    name: string;
                }>;

        const names =
            new Set(
                columns.map(
                    (column) =>
                        column.name
                )
            );


        if (
            names.has("details") &&
            names.has("logged_at")
        ) {

            database.prepare(`
                INSERT INTO audit_logs
                (
                    user_id,
                    module,
                    action,
                    details,
                    ip_address,
                    device,
                    browser,
                    logged_at
                )
                VALUES
                (?, ?, ?, ?, ?, ?, ?, datetime('now'))
            `).run(
                userId,
                module,
                action,
                details,
                "local",
                process.platform,
                "Electron"
            );

            return;
        }


        if (
            names.has("description") &&
            names.has("created_at")
        ) {

            database.prepare(`
                INSERT INTO audit_logs
                (
                    user_id,
                    action,
                    module,
                    description,
                    created_at
                )
                VALUES
                (?, ?, ?, ?, datetime('now'))
            `).run(
                userId,
                action,
                module,
                details
            );

            return;
        }


        throw new Error(
            "Unsupported audit_logs schema."
        );
    }


    /* ========================================================
       FIND USER
    ======================================================== */

    public findByUsername(
        username: string
    ): AuthUser | undefined {

        return this.db()
            .prepare(`
                SELECT
                    u.*,
                    r.name AS role_name
                FROM users u
                LEFT JOIN roles r
                    ON r.id = u.role_id
                WHERE
                    LOWER(u.username) =
                    LOWER(?)
                LIMIT 1
            `)
            .get(
                username.trim()
            ) as AuthUser | undefined;
    }


    public findById(
        id: number
    ): AuthUser | undefined {

        return this.db()
            .prepare(`
                SELECT
                    u.*,
                    r.name AS role_name
                FROM users u
                LEFT JOIN roles r
                    ON r.id = u.role_id
                WHERE u.id = ?
                LIMIT 1
            `)
            .get(id) as AuthUser | undefined;
    }


    /* ========================================================
       PASSWORD
    ======================================================== */

    public verifyPassword(
        user: AuthUser,
        password: string
    ): boolean {

        return bcrypt.compareSync(
            password,
            user.password_hash
        );
    }


    public updateLastLogin(
        userId: number
    ): void {

        this.db()
            .prepare(`
                UPDATE users
                SET
                    last_login =
                        datetime('now'),
                    failed_login_attempts = 0,
                    updated_at =
                        datetime('now')
                WHERE id = ?
            `)
            .run(userId);
    }


    /* ========================================================
       SIGN UP
    ======================================================== */

    public signup(
        payload: SignupDto
    ): {
        success: boolean;
        message: string;
        userId?: number;
    } {

        const fullName =
            payload.full_name?.trim() ||
            "";

        const username =
            payload.username?.trim() ||
            "";

        const email =
            payload.email?.trim() ||
            null;

        const phone =
            payload.phone?.trim() ||
            null;

        const password =
            payload.password ||
            "";


        if (fullName.length < 2) {

            return {
                success: false,
                message:
                    "Please enter your full name.",
            };
        }


        if (
            !/^[A-Za-z0-9._-]{3,32}$/.test(
                username
            )
        ) {

            return {
                success: false,
                message:
                    "Username must be 3-32 characters.",
            };
        }


        if (password.length < 8) {

            return {
                success: false,
                message:
                    "Password must be at least 8 characters.",
            };
        }


        /*
         * Hash before acquiring the SQLite IMMEDIATE
         * transaction so the write lock is held only
         * for the database-critical bootstrap decision.
         */
        const passwordHash =
            bcrypt.hashSync(
                password,
                12
            );


        const transaction =
            this.db().transaction(() => {

                const database =
                    this.db();


                /*
                 * Duplicate checks live inside the same
                 * write transaction as the first-user
                 * decision. This prevents signup races.
                 */
                const duplicateUsername =
                    database
                        .prepare(`
                            SELECT id
                            FROM users
                            WHERE
                                LOWER(username) =
                                LOWER(?)
                            LIMIT 1
                        `)
                        .get(username);


                if (duplicateUsername) {

                    return {
                        success: false,
                        message:
                            "This username is already registered.",
                    };
                }


                if (email) {

                    const duplicateEmail =
                        database
                            .prepare(`
                                SELECT id
                                FROM users
                                WHERE
                                    email IS NOT NULL
                                    AND LOWER(email) =
                                        LOWER(?)
                                LIMIT 1
                            `)
                            .get(email);


                    if (duplicateEmail) {

                        return {
                            success: false,
                            message:
                                "This email is already registered.",
                        };
                    }
                }


                /*
                 * SPECTRA FIRST SUPER ADMIN BOOTSTRAP V6D7C
                 *
                 * Eligibility is intentionally based on
                 * an entirely empty users table.
                 *
                 * Once any account exists, all later
                 * signups follow the normal approval flow.
                 */
                const userCountRow =
                    database
                        .prepare(`
                            SELECT
                                COUNT(*) AS total
                            FROM users
                        `)
                        .get() as {
                            total: number;
                        };


                const isFirstUser =
                    Number(
                        userCountRow?.total ??
                        0
                    ) === 0;


                if (isFirstUser) {

                    const superAdminRole =
                        database
                            .prepare(`
                                SELECT
                                    id,
                                    name
                                FROM roles
                                WHERE id = 1
                                LIMIT 1
                            `)
                            .get() as {
                                id: number;
                                name: string;
                            } | undefined;


                    if (
                        !superAdminRole
                        ||
                        String(
                            superAdminRole.name
                        ).trim() !==
                            "Super Admin"
                    ) {

                        throw new Error(
                            "First-user bootstrap requires canonical Super Admin role_id=1."
                        );
                    }


                    const result =
                        database
                            .prepare(`
                                INSERT INTO users
                                (
                                    username,
                                    password_hash,
                                    full_name,
                                    email,
                                    phone,

                                    role_id,
                                    designation,

                                    is_active,
                                    approval_status,

                                    created_by,
                                    approved_by,
                                    approved_at,

                                    created_at,
                                    updated_at
                                )
                                VALUES
                                (
                                    ?,
                                    ?,
                                    ?,
                                    ?,
                                    ?,

                                    1,
                                    NULL,

                                    1,
                                    'Approved',

                                    NULL,
                                    NULL,
                                    datetime('now'),

                                    datetime('now'),
                                    datetime('now')
                                )
                            `)
                            .run(
                                username,
                                passwordHash,
                                fullName,
                                email,
                                phone
                            );


                    const userId =
                        Number(
                            result.lastInsertRowid
                        );


                    /*
                     * The bootstrap account is self-created
                     * and self-approved by definition.
                     * Apply the self references only after
                     * the user row exists so the created_by
                     * foreign key remains valid.
                     */
                    const identityUpdate =
                        database
                            .prepare(`
                                UPDATE users
                                SET
                                    created_by = ?,
                                    approved_by = ?,
                                    updated_at =
                                        datetime('now')
                                WHERE
                                    id = ?
                                    AND role_id = 1
                                    AND is_active = 1
                                    AND approval_status =
                                        'Approved'
                            `)
                            .run(
                                userId,
                                userId,
                                userId
                            );


                    if (
                        identityUpdate.changes !==
                        1
                    ) {

                        throw new Error(
                            "First Super Admin bootstrap identity finalization failed."
                        );
                    }


                    this.writeAudit(
                        userId,
                        "AUTH",
                        "FIRST_SUPER_ADMIN_BOOTSTRAP",
                        `Initial Super Admin account created: ${username}`
                    );


                    return {
                        success: true,
                        message:
                            "First account created as Super Admin. You can sign in now.",
                        userId,
                    };
                }


                /*
                 * Existing installation / subsequent user:
                 * preserve the original approval workflow.
                 */
                const result =
                    database
                        .prepare(`
                            INSERT INTO users
                            (
                                username,
                                password_hash,
                                full_name,
                                email,
                                phone,

                                role_id,
                                designation,

                                is_active,
                                approval_status,

                                created_by,

                                created_at,
                                updated_at
                            )
                            VALUES
                            (
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,

                                NULL,
                                NULL,

                                0,
                                'Pending',

                                NULL,

                                datetime('now'),
                                datetime('now')
                            )
                        `)
                        .run(
                            username,
                            passwordHash,
                            fullName,
                            email,
                            phone
                        );


                const userId =
                    Number(
                        result.lastInsertRowid
                    );


                this.writeAudit(
                    userId,
                    "AUTH",
                    "SIGNUP_REQUEST",
                    `Account approval requested: ${username}`
                );


                return {
                    success: true,
                    message:
                        "Account created. Please wait for Super Admin approval.",
                    userId,
                };
            });


        /*
         * BEGIN IMMEDIATE serializes the first-user
         * decision before COUNT(users) is evaluated.
         */
        return transaction.immediate();
    }

    /* ========================================================
       PENDING REQUESTS
    ======================================================== */

    public getPendingSignups():
        PendingSignup[] {

        return this.db()
            .prepare(`
                SELECT
                    id,
                    username,
                    full_name,
                    email,
                    phone,
                    approval_status,
                    created_at
                FROM users
                WHERE
                    approval_status =
                        'Pending'
                    AND is_active = 0
                ORDER BY
                    created_at ASC,
                    id ASC
            `)
            .all() as PendingSignup[];
    }


    public getPendingSignupCount():
        number {

        const row =
            this.db()
                .prepare(`
                    SELECT
                        COUNT(*) AS total
                    FROM users
                    WHERE
                        approval_status =
                            'Pending'
                        AND is_active = 0
                `)
                .get() as {
                    total: number;
                };


        return Number(
            row?.total ?? 0
        );
    }


    /* ========================================================
       APPROVAL ROLES
    ======================================================== */

    public getAssignableRoles():
        AssignableRole[] {

        return this.db()
            .prepare(`
                SELECT
                    id,
                    name
                FROM roles
                WHERE id <> 1
                ORDER BY id
            `)
            .all() as AssignableRole[];
    }


    /* ========================================================
       APPROVE
    ======================================================== */

    public approveSignup(
        userId: number,
        roleId: number,
        designation: string,
        approvedBy: number
    ): {
        success: boolean;
        message: string;
    } {

        const cleanDesignation =
            designation.trim();


        if (
            !Number.isInteger(userId) ||
            !Number.isInteger(roleId)
        ) {

            return {
                success: false,
                message:
                    "Invalid approval request.",
            };
        }


        if (
            cleanDesignation.length < 2
        ) {

            return {
                success: false,
                message:
                    "Designation is required before approval.",
            };
        }


        if (
            cleanDesignation.length > 80
        ) {

            return {
                success: false,
                message:
                    "Designation is too long.",
            };
        }


        if (roleId === 1) {

            return {
                success: false,
                message:
                    "Super Admin role cannot be assigned through Sign Up approval.",
            };
        }


        const role =
            this.db()
                .prepare(`
                    SELECT
                        id,
                        name
                    FROM roles
                    WHERE
                        id = ?
                        AND id <> 1
                    LIMIT 1
                `)
                .get(roleId) as
                    AssignableRole | undefined;


        if (!role) {

            return {
                success: false,
                message:
                    "Please select a valid role.",
            };
        }


        const pending =
            this.db()
                .prepare(`
                    SELECT
                        id,
                        username
                    FROM users
                    WHERE
                        id = ?
                        AND approval_status =
                            'Pending'
                    LIMIT 1
                `)
                .get(userId) as
                    {
                        id: number;
                        username: string;
                    }
                    | undefined;


        if (!pending) {

            return {
                success: false,
                message:
                    "Pending account was not found.",
            };
        }


        const transaction =
            this.db().transaction(() => {

                const result =
                    this.db()
                        .prepare(`
                            UPDATE users
                            SET
                                role_id = ?,
                                designation = ?,

                                is_active = 1,

                                approval_status =
                                    'Approved',

                                approved_by = ?,

                                approved_at =
                                    datetime('now'),

                                rejected_at = NULL,

                                rejection_reason =
                                    NULL,

                                updated_at =
                                    datetime('now')

                            WHERE
                                id = ?
                                AND approval_status =
                                    'Pending'
                        `)
                        .run(
                            roleId,
                            cleanDesignation,
                            approvedBy,
                            userId
                        );


                if (
                    result.changes === 0
                ) {

                    throw new Error(
                        "Account approval failed."
                    );
                }


                this.writeAudit(
                    approvedBy,
                    "AUTH",
                    "SIGNUP_APPROVED",
                    `Approved ${pending.username} | Role: ${role.name} | Designation: ${cleanDesignation}`
                );
            });


        transaction();


        return {
            success: true,
            message:
                "Account approved successfully.",
        };
    }


    /* ========================================================
       REJECT
    ======================================================== */

    public rejectSignup(
        userId: number,
        rejectedBy: number,
        reason?: string
    ): {
        success: boolean;
        message: string;
    } {

        const pending =
            this.db()
                .prepare(`
                    SELECT
                        id,
                        username
                    FROM users
                    WHERE
                        id = ?
                        AND approval_status =
                            'Pending'
                    LIMIT 1
                `)
                .get(userId) as
                    {
                        id: number;
                        username: string;
                    }
                    | undefined;


        if (!pending) {

            return {
                success: false,
                message:
                    "Pending account was not found.",
            };
        }


        const cleanReason =
            reason?.trim() ||
            "Rejected by Super Admin";


        const transaction =
            this.db().transaction(() => {

                const result =
                    this.db()
                        .prepare(`
                            UPDATE users
                            SET
                                role_id = NULL,
                                designation = NULL,

                                is_active = 0,

                                approval_status =
                                    'Rejected',

                                approved_by = NULL,
                                approved_at = NULL,

                                rejected_at =
                                    datetime('now'),

                                rejection_reason = ?,

                                updated_at =
                                    datetime('now')

                            WHERE
                                id = ?
                                AND approval_status =
                                    'Pending'
                        `)
                        .run(
                            cleanReason,
                            userId
                        );


                if (
                    result.changes === 0
                ) {

                    throw new Error(
                        "Account rejection failed."
                    );
                }


                this.writeAudit(
                    rejectedBy,
                    "AUTH",
                    "SIGNUP_REJECTED",
                    `Rejected ${pending.username}: ${cleanReason}`
                );
            });


        transaction();


        return {
            success: true,
            message:
                "Account request rejected.",
        };
    }


    /* ========================================================
       CHANGE PASSWORD
    ======================================================== */

    public updateProfile(
        userId: number,
        payload: {
            full_name?: string;
            email?: string;
            phone?: string;
        }
    ): AuthUser {

        const fullName =
            String(payload.full_name ?? "")
                .trim()
                .slice(0, 160);

        const email =
            String(payload.email ?? "")
                .trim()
                .toLowerCase()
                .slice(0, 180);

        const phone =
            String(payload.phone ?? "")
                .trim()
                .slice(0, 40);

        if (fullName.length < 2) {
            throw new Error("Full name must contain at least 2 characters.");
        }

        if (
            email
            && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            throw new Error("Enter a valid email address.");
        }

        if (email) {
            const duplicate = this.db()
                .prepare(`
                    SELECT id
                    FROM users
                    WHERE LOWER(email) = LOWER(?)
                      AND id <> ?
                    LIMIT 1
                `)
                .get(email, userId);

            if (duplicate) {
                throw new Error("This email is already used by another account.");
            }
        }

        const result = this.db()
            .prepare(`
                UPDATE users
                SET full_name = ?,
                    email = NULLIF(?, ''),
                    phone = NULLIF(?, ''),
                    updated_at = datetime('now')
                WHERE id = ?
            `)
            .run(fullName, email, phone, userId);

        if (result.changes === 0) {
            throw new Error("User profile was not found.");
        }

        this.writeAudit(
            userId,
            "AUTH",
            "PROFILE_UPDATED",
            "Updated own profile from Settings Center"
        );

        const user = this.findById(userId);

        if (!user) {
            throw new Error("Updated user profile could not be loaded.");
        }

        return user;
    }

    public changePassword(
        userId: number,
        currentPassword: string,
        newPassword: string
    ): boolean {

        const user =
            this.findById(userId);


        if (!user) {
            return false;
        }


        const matches =
            bcrypt.compareSync(
                currentPassword,
                user.password_hash
            );


        if (!matches) {
            return false;
        }


        if (
            newPassword.length < 8
        ) {
            return false;
        }


        const newHash =
            bcrypt.hashSync(
                newPassword,
                12
            );


        const result =
            this.db()
                .prepare(`
                    UPDATE users
                    SET
                        password_hash = ?,
                        password_changed_at =
                            datetime('now'),
                        updated_at =
                            datetime('now')
                    WHERE id = ?
                `)
                .run(
                    newHash,
                    userId
                );

        if (result.changes > 0) {
            this.writeAudit(
                userId,
                "AUTH",
                "PASSWORD_CHANGED",
                "Changed own password from Settings Center"
            );
        }


        return result.changes > 0;
    }

    public changeUsername(
        userId: number,
        currentPassword: string,
        newUsername: string
    ): boolean {

        const user =
            this.findById(userId);

        if (!user) {
            return false;
        }

        const cleanUsername =
            String(newUsername ?? "")
                .trim()
                .toLowerCase();

        if (
            cleanUsername.length < 3 ||
            cleanUsername.length > 32
        ) {
            return false;
        }

        if (!/^[a-z0-9._-]+$/.test(cleanUsername)) {
            return false;
        }

        const matches =
            bcrypt.compareSync(
                currentPassword,
                user.password_hash
            );

        if (!matches) {
            return false;
        }

        const duplicate =
            this.db()
                .prepare(`
                    SELECT id
                    FROM users
                    WHERE LOWER(username)=LOWER(?)
                    AND id <> ?
                    LIMIT 1
                `)
                .get(
                    cleanUsername,
                    userId
                );

        if (duplicate) {
            return false;
        }

        const result =
            this.db()
                .prepare(`
                    UPDATE users
                    SET username=?,
                        updated_at=datetime('now')
                    WHERE id=?
                `)
                .run(
                    cleanUsername,
                    userId
                );

        if (result.changes > 0) {
            this.writeAudit(
                userId,
                "AUTH",
                "USERNAME_CHANGED",
                `Changed username from ${user.username} to ${cleanUsername}`
            );
        }

        return result.changes > 0;
    }

}

