import {
    ipcMain,
    shell,
} from "electron";


export function registerFileIPC(){

    ipcMain.handle(
        "files:open",
        async (
            _event,
            filePath:string
        ) => {

            if(
                !filePath
                ||
                typeof filePath !== "string"
            ){
                return {
                    success:false,
                    error:"Invalid file path"
                };
            }


            const result =
                await shell.openPath(
                    filePath
                );


            return {
                success:
                    result === "",

                error:
                    result || null
            };

        }
    );

}

export default registerFileIPC;

