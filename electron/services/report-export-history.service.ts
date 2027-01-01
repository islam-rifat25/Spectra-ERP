import {
    getDb,
} from "../db/database";


export class ReportExportHistoryService {


    static ensureSchema(): void {

        getDb()
            .exec(`
                CREATE TABLE IF NOT EXISTS report_export_history (

                    id INTEGER PRIMARY KEY AUTOINCREMENT,

                    report_name TEXT NOT NULL,

                    format TEXT NOT NULL
                        CHECK(
                            format IN(
                                'PDF',
                                'CSV'
                            )
                        ),

                    generated_by TEXT,

                    generated_at TEXT
                        DEFAULT CURRENT_TIMESTAMP,

                    file_path TEXT NOT NULL,

                    row_count INTEGER DEFAULT 0

                );


                CREATE INDEX IF NOT EXISTS
                    idx_report_export_history_date

                ON report_export_history(
                    generated_at
                );


                CREATE INDEX IF NOT EXISTS
                    idx_report_export_history_name

                ON report_export_history(
                    report_name
                );

            `);

    }




    static logExport(
        input:
            any
    ): any {


        this.ensureSchema();


        const result =
            getDb()
                .prepare(`
                    INSERT INTO report_export_history
                    (
                        report_name,
                        format,
                        generated_by,
                        file_path,
                        row_count
                    )
                    VALUES
                    (
                        ?,
                        ?,
                        ?,
                        ?,
                        ?
                    )
                `)
                .run(

                    input?.report_name
                    ??
                    "Report",

                    input?.format
                    ??
                    "PDF",

                    input?.generated_by
                    ??
                    "System",

                    input?.file_path
                    ??
                    "",

                    Number(
                        input?.row_count
                        ??
                        0
                    )

                );


        return {
            success:true,

            id:
                result.lastInsertRowid,
        };

    }




    static listHistory(
        limit:
            number =
                100
    ): any[] {


        this.ensureSchema();


        return getDb()
            .prepare(`
                SELECT
                    *
                FROM report_export_history
                ORDER BY id DESC
                LIMIT ?
            `)
            .all(
                limit
            );

    }


}


export default ReportExportHistoryService;
