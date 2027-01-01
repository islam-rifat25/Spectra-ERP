import { getDb } from "../db/database";

import {
    ActivityAuditService,
} from "./governance.service";


export class RbacManagementService {


    static getRoles(){

        const db =
            getDb();


        return db
            .prepare(`
                SELECT
                    id,
                    name

                FROM roles

                ORDER BY id
            `)
            .all();

    }



    static getPermissions(){

        const db =
            getDb();


        return db
            .prepare(`
                SELECT
                    id,
                    name,
                    description

                FROM permissions

                ORDER BY id
            `)
            .all();

    }



    static getRolePermissions(
        roleId:number
    ){

        const db =
            getDb();


        return db
            .prepare(`
                SELECT
                    p.id,
                    p.name,
                    p.description

                FROM role_permissions rp

                INNER JOIN permissions p
                    ON p.id = rp.permission_id

                WHERE rp.role_id = ?

                ORDER BY p.id
            `)
            .all(
                roleId
            );

    }



    static updateRolePermissions(
        roleId:number,
        permissionIds:number[]
    ){

        const db =
            getDb();


        const transaction =
            db.transaction(
                () => {


                    db.prepare(`
                        DELETE FROM role_permissions
                        WHERE role_id = ?
                    `)
                    .run(
                        roleId
                    );


                    const insert =
                        db.prepare(`
                            INSERT INTO role_permissions
                            (
                                role_id,
                                permission_id
                            )
                            VALUES
                            (?,?)
                        `);


                    for(
                        const permissionId
                        of
                        permissionIds
                    ){

                        insert.run(
                            roleId,
                            permissionId
                        );

                    }

                }
            );


        transaction();


        ActivityAuditService.record(
            {
                module:
                    "RBAC",

                action:
                    "UPDATE_ROLE_PERMISSION",

                entityType:
                    "ROLE_PERMISSION",

                entityId:
                    roleId,

                outcome:
                    "SUCCESS",

                details:
                    "Role permission matrix updated.",

                metadata:{
                    permissionCount:
                        permissionIds.length,
                },
            }
        );


        return {
            success:true,
        };

    }


}


export default RbacManagementService;
