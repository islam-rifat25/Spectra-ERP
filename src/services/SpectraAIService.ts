/* ============================================================
   SPECTRA AI PHASE 1B
   RENDERER SERVICE
============================================================ */

export interface SpectraAIStatus {

    success:
        boolean;

    provider:
        string;

    configured:
        boolean;

    model:
        string | null;

    mode:
        string;

    read_only:
        boolean;

    database_writes:
        boolean;

    conversation_storage:
        boolean;
}


export interface SpectraAIHistoryItem {

    role:
        "user" |
        "assistant";

    content:
        string;
}


export interface SpectraAIResponse {

    success:
        boolean;

    mode?:
        string;

    provider?:
        string;

    model?:
        string | null;

    answer?:
        string;

    message?:
        string;

    warning?:
        string;

    provider_error?:
        string;

    read_only?:
        boolean;
}


function aiApi():
    any {

    const rootApi:
        any =
        window.api;


    const api =
        rootApi
            ?.ai;


    if (
        !api ||
        typeof api.status !==
            "function" ||
        typeof api.ask !==
            "function"
    ) {

        throw new Error(
            "Spectra AI API is unavailable. Fully restart Electron so the latest preload can load."
        );
    }


    return api;
}


class SpectraAIService {

    async status():
        Promise<SpectraAIStatus> {

        return await aiApi()
            .status();
    }


    async ask(
        question:
            string,
        history:
            SpectraAIHistoryItem[] = []
    ): Promise<SpectraAIResponse> {

        return await aiApi()
            .ask({

                question,

                history,
            });
    }
}


export default new SpectraAIService();