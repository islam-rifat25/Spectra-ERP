function api() {

    const bridge =
        (window as any)
            .api
            ?.finance;


    if (!bridge) {

        throw new Error(
            "Finance API is unavailable."
        );
    }


    return bridge;
}


export const FinanceService = {

    summary:
        async () =>
            api()
                .summary(),

    accounts:
        async () =>
            api()
                .accounts(),


    createBankAccount:
        async (
            data:
                any
        ) =>
            api()
                .createBankAccount(
                    data
                ),

    createMobileBankingAccount:
        async (
            data:
                any
        ) =>
            api()
                .createMobileBankingAccount(
                    data
                ),

    updateBankAccount:
        async (
            data:
                any
        ) =>
            api()
                .updateBankAccount(
                    data
                ),

    updateMobileBankingAccount:
        async (
            data:
                any
        ) =>
            api()
                .updateMobileBankingAccount(
                    data
                ),

    deactivateBankAccount:
        async (
            data:
                any
        ) =>
            api()
                .deactivateBankAccount(
                    data
                ),

    deactivateMobileBankingAccount:
        async (
            data:
                any
        ) =>
            api()
                .deactivateMobileBankingAccount(
                    data
                ),


    transactions:
        async (
            limit:
                number = 500
        ) =>
            api()
                .transactions(
                    limit
                ),

    transfer:
        async (
            data:
                any
        ) =>
            api()
                .transfer(
                    data
                ),

    withdraw:
        async (
            data:
                any
        ) =>
            api()
                .withdraw(
                    data
                ),

    cheques:
        async () =>
            api()
                .cheques(),

    chequeDeposit:
        async (
            data:
                any
        ) =>
            api()
                .chequeDeposit(
                    data
                ),

    chequeClear:
        async (
            data:
                any
        ) =>
            api()
                .chequeClear(
                    data
                ),

    chequeBounce:
        async (
            data:
                any
        ) =>
            api()
                .chequeBounce(
                    data
                ),
};


export default FinanceService;
