import { ipcMain } from "electron";
import { getDb } from "../db/database";

type IPCMethods = {
    [key: string]: string;
};

export function registerIPC(
    module: string,
    methods: IPCMethods
) {

    Object.entries(methods).forEach(
        ([action, sql]) => {

            const channel = `${module}:${action}`;

            ipcMain.handle(
                channel,
                (_event, ...params) => {

                    const db = getDb();

                    const statement =
                        sql.replace(
                            /\$(\d+)/g,
                            "?"
                        );


                   if (action === "getAll") {

    const validParams = params.filter(
        p => p !== undefined && p !== null
    );

    if (validParams.length === 0) {
        return db.prepare(statement).all();
    }

    return db
        .prepare(statement)
        .all(...validParams);

}


                    if (action === "getById") {

                        return db
                            .prepare(statement)
                            .get(...params);

                    }


                    if (
                        action === "delete"
                    ) {

                        return db
                            .prepare(statement)
                            .run(...params);

                    }


                    return db
                        .prepare(statement)
                        .run(...params);
                }
            );
        }
    );
}