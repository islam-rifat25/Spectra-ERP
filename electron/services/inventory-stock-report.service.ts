import {
    getDb,
} from "../db/database";
import PurchaseCogsService from "./purchase-cogs.service";


export class InventoryStockReportService {


    static lookups(): any {

        PurchaseCogsService.ensureSchema();


        return {

            materials:
                getDb()
                    .prepare(`
                        SELECT
                            id,
                            material_code,
                            material_name,
                            unit
                        FROM inventory_materials
                        WHERE COALESCE(is_active,1)=1
                        ORDER BY material_name
                    `)
                    .all(),

        };

    }



    static report(
        input:
            any
    ): any {

        PurchaseCogsService.ensureSchema();


        const materialId =
            input?.material_id
            ??
            null;


        const fromDate =
            input?.from_date
            ??
            null;


        const toDate =
            input?.to_date
            ??
            null;



        let sql = `

            SELECT

                im.movement_date,

                im.movement_type,

                m.material_code,

                m.material_name,

                m.unit,

                im.quantity_in,

                im.quantity_out,

                im.unit_cost,

                im.total_value,

                im.reference,

                im.notes


            FROM inventory_movements im


            INNER JOIN inventory_materials m

                ON m.id = im.material_id


            WHERE 1 = 1

        `;


        const params:any[] = [];



        if(materialId){

            sql += `
                AND im.material_id = ?
            `;

            params.push(
                materialId
            );

        }



        if(fromDate){

            sql += `
                AND date(im.movement_date)
                    >= date(?)
            `;

            params.push(
                fromDate
            );

        }



        if(toDate){

            sql += `
                AND date(im.movement_date)
                    <= date(?)
            `;

            params.push(
                toDate
            );

        }



        sql += `

            ORDER BY

                date(im.movement_date),

                im.id

        `;



        const rows =
            getDb()
                .prepare(sql)
                .all(
                    ...params
                );



        let balance = 0;


        const ledger =
            rows.map(
                (
                    row:any
                ) => {


                    balance +=
                        Number(
                            row.quantity_in
                            ||
                            0
                        )
                        -
                        Number(
                            row.quantity_out
                            ||
                            0
                        );


                    return {

                        ...row,

                        balance_qty:
                            balance,

                    };

                }
            );



        return {

            rows:
                ledger,

            total_rows:
                ledger.length,

        };

    }


}


export default InventoryStockReportService;
