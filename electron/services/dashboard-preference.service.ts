import {
    getDb,
} from "../db/database";


export interface DashboardPreferenceItem {

    widgetKey:string;

    visible:number;

    position:number;

}



export class DashboardPreferenceService {



    static getPreferences(
        userId:number
    ){

        const db =
            getDb();


        return db
            .prepare(`
                SELECT

                    widget_key AS widgetKey,

                    visible,

                    position


                FROM dashboard_preferences


                WHERE user_id = ?


                ORDER BY position ASC

            `)
            .all(
                userId
            );

    }




    static savePreferences(
        userId:number,
        items:DashboardPreferenceItem[]
    ){

        const db =
            getDb();



        const transaction =
            db.transaction(
                () => {


                    const remove =
                        db.prepare(`
                            DELETE FROM dashboard_preferences
                            WHERE user_id = ?
                        `);


                    remove.run(
                        userId
                    );



                    const insert =
                        db.prepare(`
                            INSERT INTO dashboard_preferences
                            (
                                user_id,
                                widget_key,
                                visible,
                                position
                            )

                            VALUES
                            (?,?,?,?)
                        `);



                    items.forEach(
                        (
                            item,
                            index
                        ) => {


                            insert.run(

                                userId,

                                item.widgetKey,

                                item.visible,

                                item.position
                                ??
                                index

                            );


                        }
                    );


                }
            );



        transaction();



        return {
            success:true,
        };

    }




    static resetPreferences(
        userId:number
    ){

        const db =
            getDb();


        db.prepare(`
            DELETE FROM dashboard_preferences

            WHERE user_id = ?
        `)
        .run(
            userId
        );


        return {
            success:true,
        };

    }


}


export default DashboardPreferenceService;
