function api():

    any {

    const bridge =
        (window as any)
            .api
            ?.liabilities;


    if (
        !bridge
    ) {

        throw new Error(
            "Liabilities API is unavailable. Fully restart Electron."
        );
    }


    return bridge;
}


export const LiabilityService = {


    summary:
        () =>
            api()
                .summary(),


    list:
        (
            filters?:
                any
        ) =>
            api()
                .list(
                    filters
                    ??
                    {}
                ),


    detail:
        (
            id:
                number
        ) =>
            api()
                .detail(
                    id
                ),


    ledger:
        (
            input?:
                any
        ) =>
            api()
                .ledger(
                    input
                    ??
                    {}
                ),

    saveLedger:
        (
            input?:
                any
        ) =>
            api()
                .saveLedger(
                    input
                    ??
                    {}
                ),

    financeAccounts:
        () =>
            api()
                .financeAccounts(),


    create:
        (
            data:
                any
        ) =>
            api()
                .create(
                    data
                ),


    add:
        (
            data:
                any
        ) =>
            api()
                .add(
                    data
                ),


    repay:
        (
            data:
                any
        ) =>
            api()
                .repay(
                    data
                ),


    update:
        (
            id:
                number,
            data:
                any
        ) =>
            api()
                .update(
                    id,
                    data
                ),


    close:
        (
            id:
                number
        ) =>
            api()
                .close(
                    id
                ),
};


export default LiabilityService;
