from datetime import date

from fastapi import APIRouter, HTTPException, Query

from app.repositories.finance import categories, expenses, incomes
from app.schemas.finance import DashboardSummary, MonthValue, ReportSummary
from app.services.finance import dashboard_summary, report_summary

router = APIRouter(prefix="/api", tags=["Dashboard e relatórios"])


@router.get("/dashboard", response_model=DashboardSummary)
def get_dashboard(
    month: MonthValue = Query(default=date.today().strftime("%Y-%m")),
) -> DashboardSummary:
    return dashboard_summary(month, incomes.list(), expenses.list())


@router.get("/reports", response_model=ReportSummary)
def get_report(
    start_month: MonthValue,
    end_month: MonthValue,
) -> ReportSummary:
    try:
        return report_summary(
            start_month,
            end_month,
            incomes.list(),
            expenses.list(),
            categories.list(),
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
