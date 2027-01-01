import {
    AuthRepository,
} from "../repositories/AuthRepository";

import type {
    SignupDto,
} from "../repositories/AuthRepository";

import {
    CustomerApprovalService,
} from "./customer-approval.service";

import {
    readProfilePhotoDataUrl,
} from "../utils/profile-photo";

import {
    ActivityAuditService,
    BusinessApprovalService,
} from "./governance.service";


export interface LoginDto {

    username: string;

    password: string;
}


export interface ChangePasswordDto {

    userId: number;

    currentPassword: string;

    newPassword: string;
}


export interface UpdateProfileDto {

    full_name?: string;

    email?: string;

    phone?: string;
}


export class AuthService {

    private repository:
        AuthRepository;

    private currentUserData:
        any = null;

    private currentSessionId:
        number | null = null;

    private currentSessionToken:
        string | null = null;


    constructor() {

        this.repository =
            new AuthRepository();

        ActivityAuditService
            .closeOrphanedSessions();
    }



    private getUserPermissions(
        roleId:
            number | null
    ): string[] {


        if(!roleId){
            return [];
        }


        const database =
            require("../db/database")
                .getDb();


        const rows =
            database
                .prepare(`
                    SELECT
                        p.name

                    FROM role_permissions rp

                    INNER JOIN permissions p
                        ON p.id = rp.permission_id

                    WHERE rp.role_id = ?

                    ORDER BY p.id
                `)
                .all(
                    Number(roleId)
                );


        return rows.map(
            (
                row:any
            ) =>
                row.name
        );

    }



    private safeUser(
        user: any
    ): any {
        const {
            password_hash,
            ...safeUser
        } = user ?? {};

        return {
            ...safeUser,
            profile_photo:
                readProfilePhotoDataUrl(
                    user?.profile_photo
                ),

            permissions:
                this.getUserPermissions(
                    user?.role_id
                ),
        };
    }


    public reloadCurrentUser(): any {
        if (!this.currentUserData?.id) {
            return null;
        }

        const user = this.repository.findById(
            Number(this.currentUserData.id)
        );

        if (!user) {
            this.currentUserData = null;
            return null;
        }

        this.currentUserData = this.safeUser(user);
        return this.currentUserData;
    }


    public login(
        credentials: LoginDto
    ) {

        const username =
            credentials.username?.trim() ||
            "";

        const password =
            credentials.password ||
            "";


        const user =
            this.repository
                .findByUsername(
                    username
                );


        if (!user) {

            ActivityAuditService
                .loginFailed(
                    username,
                    "UNKNOWN_USER"
                );

            return {
                success: false,
                message:
                    "Invalid username or password.",
            };
        }


        const validPassword =
            this.repository
                .verifyPassword(
                    user,
                    password
                );


        if (!validPassword) {

            ActivityAuditService
                .loginFailed(
                    username,
                    "INVALID_PASSWORD",
                    Number(user.id)
                );

            return {
                success: false,
                message:
                    "Invalid username or password.",
            };
        }


        if (
            user.approval_status ===
            "Pending"
        ) {

            ActivityAuditService
                .loginFailed(
                    username,
                    "ACCOUNT_PENDING",
                    Number(user.id)
                );

            return {
                success: false,
                message:
                    "Your account is awaiting Super Admin approval.",
            };
        }


        if (
            user.approval_status ===
            "Rejected"
        ) {

            ActivityAuditService
                .loginFailed(
                    username,
                    "ACCOUNT_REJECTED",
                    Number(user.id)
                );

            return {
                success: false,
                message:
                    "Your account request was rejected. Please contact the Super Admin.",
            };
        }


        if (
            Number(
                user.is_active
            ) !== 1
        ) {

            ActivityAuditService
                .loginFailed(
                    username,
                    "ACCOUNT_INACTIVE",
                    Number(user.id)
                );

            return {
                success: false,
                message:
                    "Your account is currently inactive.",
            };
        }


        this.repository
            .updateLastLogin(
                user.id
            );


        const safeUser =
            this.safeUser(user);


        this.currentUserData =
            safeUser;

        const session =
            ActivityAuditService
                .startSession(
                    safeUser
                );

        this.currentSessionId =
            session.id;

        this.currentSessionToken =
            session.token;


        return {
            success: true,
            user: safeUser,
        };
    }


    public signup(
        payload: SignupDto
    ) {

        return this.repository
            .signup(payload);
    }


    private isSuperAdmin():
        boolean {

        return (
            this.currentUserData !==
                null
            &&
            Number(
                this.currentUserData
                    .role_id
            ) === 1
        );
    }


    public pendingSignups() {

        if (!this.isSuperAdmin()) {

            return {
                success: false,
                message:
                    "Super Admin access required.",
                requests: [],
            };
        }


        return {
            success: true,

            requests:
                this.repository
                    .getPendingSignups(),
        };
    }


    public approvalCount() {

        if (!this.isSuperAdmin()) {

            return {
                success: true,
                count: 0,
            };
        }


        const signupCount =
            this.repository
                .getPendingSignupCount();


        const customerCount =
            CustomerApprovalService
                .pendingCountForSuperAdmin(
                    this.currentUserData
                );

        const businessActionCount =
            BusinessApprovalService
                .pendingCount();


        return {
            success: true,

            count:
                Number(
                    signupCount ||
                    0
                )
                +
                Number(
                    customerCount ||
                    0
                )
                +
                Number(
                    businessActionCount ||
                    0
                ),
        };
    }


    public assignableRoles() {

        if (!this.isSuperAdmin()) {

            return {
                success: false,
                roles: [],
            };
        }


        return {
            success: true,

            roles:
                this.repository
                    .getAssignableRoles(),
        };
    }


    public approveSignup(
        payload: {
            userId: number;
            roleId: number;
            designation: string;
        }
    ) {

        if (!this.isSuperAdmin()) {

            return {
                success: false,
                message:
                    "Super Admin access required.",
            };
        }


        return this.repository
            .approveSignup(
                Number(
                    payload.userId
                ),
                Number(
                    payload.roleId
                ),
                payload.designation ||
                    "",
                Number(
                    this.currentUserData.id
                )
            );
    }


    public rejectSignup(
        payload: {
            userId: number;
            reason?: string;
        }
    ) {

        if (!this.isSuperAdmin()) {

            return {
                success: false,
                message:
                    "Super Admin access required.",
            };
        }


        return this.repository
            .rejectSignup(
                Number(
                    payload.userId
                ),
                Number(
                    this.currentUserData.id
                ),
                payload.reason
            );
    }


    public logout() {

        ActivityAuditService
            .endSession(
                this.currentSessionId,
                this.currentUserData,
                "USER_LOGOUT"
            );

        this.currentUserData =
            null;

        this.currentSessionId =
            null;

        this.currentSessionToken =
            null;


        return {
            success: true,
        };
    }


    public currentUser() {

        return this.currentUserData;
    }


    public currentSessionIdValue():
        number | null {

        return this.currentSessionId;
    }


    public currentSessionTokenValue():
        string | null {

        return this.currentSessionToken;
    }


    public verifySession() {

        ActivityAuditService
            .touchSession(
                this.currentSessionId
            );

        return {
            authenticated:
                this.currentUserData !==
                null,

            user:
                this.currentUserData,
        };
    }


    public changePassword(
        payload: ChangePasswordDto
    ) {

        if (
            !this.currentUserData
            ||
            Number(
                this.currentUserData.id
            ) !==
            Number(
                payload.userId
            )
        ) {

            return {
                success: false,
            };
        }


        const success =
            this.repository
                .changePassword(
                    payload.userId,
                    payload.currentPassword,
                    payload.newPassword
                );


        return {
            success,
            message:
                success
                    ? "Password changed successfully."
                    : "Current password is incorrect or the new password is invalid.",
        };
    }


    public updateProfile(
        payload: UpdateProfileDto
    ) {

        if (!this.currentUserData) {
            throw new Error("Authentication required.");
        }

        const user = this.repository.updateProfile(
            Number(this.currentUserData.id),
            payload
        );

        const safeUser =
            this.safeUser(user);

        this.currentUserData = safeUser;

        return {
            success: true,
            user: safeUser,
            message: "Profile updated successfully.",
        };
    }

    public changeUsername(
        userId: number,
        currentPassword: string,
        newUsername: string
    ) {


        const existingUser =
            this.repository.findById(
                Number(userId)
            );


        const oldUsername =
            existingUser?.username
            ||
            null;



        const success =
            this.repository.changeUsername(
                userId,
                currentPassword,
                newUsername
            );


        if(success){

            ActivityAuditService.record(
                {
                    userId,
                    username:
                        newUsername,

                    module:
                        "AUTH",

                    action:
                        "CHANGE_USERNAME",

                    entityType:
                        "USER",

                    entityId:
                        userId,

                    outcome:
                        "SUCCESS",

                    details:
                        "Username changed successfully.",

                    metadata:{
                        oldUsername,
                        newUsername,
                    },
                }
            );

        }


        return {
            success,
            message:
                success
                    ? "Username changed successfully."
                    : "Current password is incorrect or username is unavailable."
        };
    }

}
