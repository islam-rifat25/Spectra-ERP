import {
    app,
} from "electron";
import {
    execFileSync,
    spawnSync,
} from "child_process";
import path from "path";


export interface SpectraLicenseState {
    valid:
        boolean;

    installationId:
        string;

    expires:
        string | null;

    reason:
        string;
}


export class SpectraLicenseService {

    private static resourcePath(
        fileName:
            string
    ):
        string {

        if (app.isPackaged) {

            return path.join(
                process.resourcesPath,
                fileName
            );
        }

        return path.join(
            app.getAppPath(),
            "build",
            fileName
        );
    }


    private static powershell():
        string {

        return (
            process.env.SystemRoot
            ?
                path.join(
                    process.env.SystemRoot,
                    "System32",
                    "WindowsPowerShell",
                    "v1.0",
                    "powershell.exe"
                )
            :
                "powershell.exe"
        );
    }


    private static readProductKey():
        string {

        try {

            const output =
                execFileSync(
                    "reg.exe",
                    [
                        "query",
                        "HKCU\\Software\\SpectraERP",
                        "/v",
                        "ProductKey",
                    ],
                    {
                        encoding:
                            "utf8",

                        windowsHide:
                            true,
                    }
                );

            const match =
                output.match(
                    /ProductKey\s+REG_SZ\s+(.+)$/im
                );

            return String(
                match?.[1]
                ??
                ""
            ).trim();
        }
        catch {

            return "";
        }
    }


    static installationId():
        string {

        const verifier =
            this.resourcePath(
                "SpectraVerifyLicense.ps1"
            );

        const result =
            spawnSync(
                this.powershell(),
                [
                    "-NoProfile",
                    "-ExecutionPolicy",
                    "Bypass",
                    "-File",
                    verifier,
                    "-Mode",
                    "InstallationId",
                ],
                {
                    encoding:
                        "utf8",

                    windowsHide:
                        true,

                    timeout:
                        15000,
                }
            );

        return String(
            result.stdout
            ??
            ""
        ).trim();
    }


    static validateInstalledLicense():
        SpectraLicenseState {

        const installationId =
            this.installationId();

        const productKey =
            this.readProductKey();

        if (!productKey) {

            return {
                valid:
                    false,

                installationId,

                expires:
                    null,

                reason:
                    "No Product Key is activated on this computer.",
            };
        }

        const verifier =
            this.resourcePath(
                "SpectraVerifyLicense.ps1"
            );

        const publicKey =
            this.resourcePath(
                "license-public.xml"
            );

        const result =
            spawnSync(
                this.powershell(),
                [
                    "-NoProfile",
                    "-ExecutionPolicy",
                    "Bypass",
                    "-File",
                    verifier,
                    "-Mode",
                    "Verify",
                    "-ProductKey",
                    productKey,
                    "-PublicKeyPath",
                    publicKey,
                    "-Json",
                ],
                {
                    encoding:
                        "utf8",

                    windowsHide:
                        true,

                    timeout:
                        15000,
                }
            );

        const raw =
            String(
                result.stdout
                ??
                ""
            ).trim();

        try {

            const data =
                JSON.parse(
                    raw
                ) as
                    {
                        valid?:
                            boolean;

                        installation_id?:
                            string;

                        expires?:
                            string;

                        reason?:
                            string;
                    };

            return {
                valid:
                    Boolean(
                        data.valid
                    ),

                installationId:
                    String(
                        data.installation_id
                        ??
                        installationId
                    ),

                expires:
                    data.expires
                    ?
                        String(
                            data.expires
                        )
                    :
                        null,

                reason:
                    String(
                        data.reason
                        ??
                        (
                            data.valid
                            ?
                                ""
                            :
                                "Product Key validation failed."
                        )
                    ),
            };
        }
        catch {

            return {
                valid:
                    false,

                installationId,

                expires:
                    null,

                reason:
                    (
                        raw
                        ||
                        String(
                            result.stderr
                            ??
                            "Product Key validation failed."
                        ).trim()
                    ),
            };
        }
    }
}


export default SpectraLicenseService;
