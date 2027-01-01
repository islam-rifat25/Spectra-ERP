export type DashboardWidgetKey =
    | "profile"
    | "datetime"
    | "kpi"
    | "insights"
    | "approval"
    | "quickActions"
    | "customerPerformance"
    | "customerComplaint";


export const DASHBOARD_WIDGET_CONFIG:
    Record<string, DashboardWidgetKey[]> = {


    "Super Admin": [

        "profile",
        "datetime",
        "kpi",
        "insights",
        "approval",
        "quickActions",

        "customerPerformance",

        "customerComplaint",

    ],



    "Admin": [

        "profile",
        "datetime",
        "kpi",
        "insights",
        "approval",
        "quickActions",

        "customerPerformance",

        "customerComplaint",

    ],



    "Manager": [

        "profile",
        "datetime",
        "kpi",
        "insights",
        "approval",

        "customerPerformance",

        "customerComplaint",

    ],



    "Accounts": [

        "profile",
        "datetime",
        "kpi",

        "customerPerformance",

        "customerComplaint",

    ],



    "Operator": [

        "profile",
        "datetime",

    ],



    "User": [

        "profile",
        "datetime",

    ],

};



export function canShowDashboardWidget(
    role:string,
    widget:DashboardWidgetKey
):boolean {


    const widgets =
        DASHBOARD_WIDGET_CONFIG[
            role
        ]
        ??
        DASHBOARD_WIDGET_CONFIG.User;


    return widgets.includes(
        widget
    );

}
