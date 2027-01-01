import {
    useEffect,
    useState,
} from "react";

import {
    Box,
    Button,
    Checkbox,
    FormControlLabel,
    MenuItem,
    Paper,
    Select,
    Typography,
} from "@mui/material";


export default function RolePermissionMatrixPanel(){

    const [message, setMessage] = useState("");
    const [
        roles,
        setRoles,
    ] =
        useState<any[]>([]);


    const [
        permissions,
        setPermissions,
    ] =
        useState<any[]>([]);


    const [
        selectedRole,
        setSelectedRole,
    ] =
        useState<number | "">("");


    const [
        selectedPermissions,
        setSelectedPermissions,
    ] =
        useState<number[]>([]);


    const loadData =
        async () => {

            try {
                const roleList = await window.api.rbac.getRoles();
                setRoles(Array.isArray(roleList) ? roleList : []);
                const permissionList = await window.api.rbac.getPermissions();
                setPermissions(Array.isArray(permissionList) ? permissionList : []);
                setMessage(Array.isArray(permissionList) && permissionList.length
                    ? "" : "No permissions defined in this company's RBAC schema.");
            } catch (error) {
                setMessage(error instanceof Error ? error.message : String(error));
            }

        };



    const loadRolePermissions =
        async (
            roleId:number
        ) => {

            const result = await window.api.rbac.getRolePermissions(roleId);


            setSelectedPermissions(
                (result ?? [])
                    .map(
                        (
                            item:any
                        ) =>
                            item.id
                    )
            );

        };



    useEffect(
        () => {

            loadData();

        },
        []
    );



    const togglePermission =
        (
            id:number
        ) => {

            setSelectedPermissions(
                previous =>
                    previous.includes(id)

                    ?

                    previous.filter(
                        item =>
                            item !== id
                    )

                    :

                    [
                        ...previous,
                        id
                    ]
            );

        };



    const save =
        async () => {

            if(
                !selectedRole
            ){
                return;
            }


            await window.api
                .rbac
                .updateRolePermissions(
                    {
                        roleId:
                            Number(
                                selectedRole
                            ),

                        permissionIds:
                            selectedPermissions,
                    }
                );

        };



    return (

        <Paper
            sx={{
                p:3,
            }}
        >

            <Typography
                variant="h6"
                fontWeight={700}
            >
                Role Permission Matrix
            </Typography>
            {message && <Typography color="error" sx={{ mt: 1 }}>{message}</Typography>}


            <Select
                fullWidth
                value={selectedRole}
                sx={{
                    mt:2,
                    mb:2,
                }}
                onChange={
                    e => {

                        const id =
                            Number(
                                e.target.value
                            );


                        setSelectedRole(
                            id
                        );


                        loadRolePermissions(
                            id
                        );

                    }
                }
            >

                {
                    roles.map(
                        role =>
                        (
                            <MenuItem
                                key={role.id}
                                value={role.id}
                            >
                                {
                                    role.name
                                }
                            </MenuItem>
                        )
                    )
                }

            </Select>


            <Box>

                {
                    permissions.map(
                        permission =>
                        (
                            <FormControlLabel

                                key={
                                    permission.id
                                }

                                control={
                                    <Checkbox
                                        checked={
                                            selectedPermissions.includes(
                                                permission.id
                                            )
                                        }

                                        onChange={() =>
                                            togglePermission(
                                                permission.id
                                            )
                                        }
                                    />
                                }


                                label={
                                    permission.name
                                }

                            />

                        )
                    )
                }

            </Box>


            <Button
                variant="contained"
                onClick={save}
            >
                Save Changes
            </Button>


        </Paper>

    );

}
