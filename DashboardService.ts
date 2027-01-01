export type SalesPeriod =
    | "day"
    | "week"
    | "month"
    | "year";


export interface DashboardKPI {

    todaySales: {
        total: number;
    };

    weekSales: {
        total: number;
    };

    monthSales: {
        total: number;
    };

    yearSales: {
        total: number;
    };
}


export interface SalesInsights {

    period: SalesPeriod;

    growth: {

        currentSales: number;

        previousSales: number;

        growthAmount: number;

        growthPercent:
            number | null;
    };

    topSeller:
        | {
            id: number;

            fullName: string;

            designation:
                string | null;

            sales: number;

            invoiceCount: number;
        }
        | null;
}


class DashboardService {

    async getKPI():
        Promise<DashboardKPI> {

        return await
            window.api.dashboard
                .getKPI();
    }


    async getSalesInsights(
        period: SalesPeriod
    ): Promise<SalesInsights> {

        return await
            window.api.dashboard
                .getSalesInsights(
                    period
                );
    }
}


export default new DashboardService();