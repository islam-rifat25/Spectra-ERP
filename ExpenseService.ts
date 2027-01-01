function api() {

    const bridge =
        (window as any)
            .api
            ?.expenses;

    if (!bridge) {

        throw new Error(
            "Expense API is unavailable."
        );
    }

    return bridge;
}


export const ExpenseService = {

    nextNumber:
        async () =>
            api()
                .nextNumber(),

    categories:
        async () =>
            api()
                .categories(),

    bankAccounts:
        async () =>
            api()
                .bankAccounts(),

    mobileAccounts:
        async () =>
            api()
                .mobileAccounts(),

    list:
        async (
            filters?:
                any
        ) =>
            api()
                .list(
                    filters
                    ||
                    {}
                ),

    summary:
        async () =>
            api()
                .summary(),

    create:
        async (
            data:
                any
        ) =>
            api()
                .create(
                    data
                ),

    update:
        async (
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

    delete:
        async (
            id:
                number,

            userId?:
                number | null
        ) =>
            api()
                .delete(
                    id,
                    userId
                    ??
                    null
                ),

    saveReceipt:
        async (
            data:
                {
                    expense_id:
                        number;

                    data_url:
                        string;
                }
        ) =>
            api()
                .saveReceipt(
                    data
                ),
};


export default ExpenseService;
