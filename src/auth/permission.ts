export function hasPermission(
    permissions:
        string[] | undefined,

    permission:
        string
): boolean {

    return Boolean(
        permissions
        &&
        permissions.includes(
            permission
        )
    );

}


export function hasAnyPermission(
    permissions:
        string[] | undefined,

    required:
        string[]
): boolean {

    return required.some(
        permission =>
            permissions?.includes(
                permission
            )
    );

}


export function hasAllPermissions(
    permissions:
        string[] | undefined,

    required:
        string[]
): boolean {

    return required.every(
        permission =>
            permissions?.includes(
                permission
            )
    );

}
