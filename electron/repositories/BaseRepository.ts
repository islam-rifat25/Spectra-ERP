import { getDb } from "../db/database";
import type Database from "better-sqlite3";


export abstract class BaseRepository {


    protected get database(): Database.Database {

        return getDb();

    }



    protected execute(
        sql: string,
        params: unknown[] = []
    ): Database.RunResult {

        return this.database
            .prepare(sql)
            .run(...params);

    }



    protected queryOne<T>(
        sql: string,
        params: unknown[] = []
    ): T | undefined {

        return this.database
            .prepare(sql)
            .get(...params) as T | undefined;

    }



    protected queryAll<T>(
        sql: string,
        params: unknown[] = []
    ): T[] {

        return this.database
            .prepare(sql)
            .all(...params) as T[];

    }



    protected existsQuery(
        sql: string,
        params: unknown[] = []
    ): boolean {

        const result = this.database
            .prepare(sql)
            .get(...params);

        return !!result;

    }



    protected transaction<T>(
        callback: () => T
    ): T {

        const trx =
            this.database.transaction(
                callback
            );

        return trx();

    }


}
