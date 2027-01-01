/**
 * SPECTRA RBAC IPC
 *
 * RBAC endpoints (rbac:getRoles, rbac:getPermissions, rbac:getRolePermissions,
 * rbac:updateRolePermissions) are securely handled and audited in settings.ipc.ts.
 * This registration function ensures no duplicate IPC handler errors occur.
 */
export function registerRbacIPC(): void {
    // All RBAC IPC channels are managed via settings.ipc.ts
}
