from calendar import monthrange
from datetime import date
from decimal import Decimal

from app.models.finance import (
    BudgetRecord,
    CategoryRecord,
    EntryRecord,
    EntryStatus,
)
from app.schemas.finance import (
    BudgetSummary,
    CategoryReport,
    DashboardSummary,
    MonthlyReport,
    ReportSummary,
)

ZERO = Decimal("0.00")


def month_bounds(month: str) -> tuple[date, date]:
    year, month_number = (int(part) for part in month.split("-"))
    return date(year, month_number, 1), date(
        year,
        month_number,
        monthrange(year, month_number)[1],
    )


def month_sequence(start_month: str, end_month: str) -> list[str]:
    start_year, start_number = (int(part) for part in start_month.split("-"))
    end_year, end_number = (int(part) for part in end_month.split("-"))
    if (start_year, start_number) > (end_year, end_number):
        raise ValueError("O mês inicial deve ser anterior ou igual ao mês final.")

    months: list[str] = []
    year, month_number = start_year, start_number
    while (year, month_number) <= (end_year, end_number):
        months.append(f"{year:04d}-{month_number:02d}")
        month_number += 1
        if month_number == 13:
            year += 1
            month_number = 1
    if len(months) > 24:
        raise ValueError("O período do relatório não pode ultrapassar 24 meses.")
    return months


def dashboard_summary(
    month: str,
    incomes: list[EntryRecord],
    expenses: list[EntryRecord],
    today: date | None = None,
) -> DashboardSummary:
    start, end = month_bounds(month)
    current_date = today or date.today()
    income_for_month = [
        item for item in incomes
        if item.archived_at is None and start <= item.date <= end
    ]
    expenses_for_month = [
        item for item in expenses
        if item.archived_at is None and start <= item.date <= end
    ]
    received = sum(
        (item.amount for item in income_for_month if item.status == EntryStatus.SETTLED),
        ZERO,
    )
    paid = sum(
        (item.amount for item in expenses_for_month if item.status == EntryStatus.SETTLED),
        ZERO,
    )
    expected = sum(
        (item.amount for item in income_for_month if item.status == EntryStatus.PENDING),
        ZERO,
    )
    pending = sum(
        (item.amount for item in expenses_for_month if item.status == EntryStatus.PENDING),
        ZERO,
    )
    overdue_entries = [
        item for item in expenses
        if item.archived_at is None
        and item.status == EntryStatus.PENDING
        and item.date < current_date
    ]
    overdue = sum((item.amount for item in overdue_entries), ZERO)

    return DashboardSummary(
        month=month,
        received_income=received,
        paid_expenses=paid,
        balance=received - paid,
        expected_income=expected,
        pending_expenses=pending,
        overdue_expenses=overdue,
        overdue_expenses_count=len(overdue_entries),
    )


def budget_summaries(
    month: str,
    budgets: list[BudgetRecord],
    categories: list[CategoryRecord],
    expenses: list[EntryRecord],
    include_archived: bool = False,
) -> list[BudgetSummary]:
    start, end = month_bounds(month)
    category_names = {category.id: category.name for category in categories}
    results: list[BudgetSummary] = []
    for budget in budgets:
        if (budget.archived_at is not None and not include_archived) or budget.month != month:
            continue
        matching = [
            item for item in expenses
            if item.archived_at is None
            and item.category_id == budget.category_id
            and start <= item.date <= end
        ]
        spent = sum(
            (item.amount for item in matching if item.status == EntryStatus.SETTLED),
            ZERO,
        )
        pending = sum(
            (item.amount for item in matching if item.status == EntryStatus.PENDING),
            ZERO,
        )
        percent = (spent / budget.amount * 100).quantize(Decimal("0.01"))
        results.append(
            BudgetSummary(
                id=budget.id,
                category_id=budget.category_id,
                category_name=category_names.get(budget.category_id, "Categoria arquivada"),
                month=budget.month,
                amount=budget.amount,
                spent_amount=spent,
                pending_amount=pending,
                remaining_amount=max(budget.amount - spent, ZERO),
                percent_used=percent,
                archived_at=budget.archived_at,
            )
        )
    return sorted(results, key=lambda item: item.category_name.casefold())


def report_summary(
    start_month: str,
    end_month: str,
    incomes: list[EntryRecord],
    expenses: list[EntryRecord],
    categories: list[CategoryRecord],
) -> ReportSummary:
    months = month_sequence(start_month, end_month)
    monthly: list[MonthlyReport] = []
    for month in months:
        start, end = month_bounds(month)
        month_incomes = [
            item for item in incomes
            if item.archived_at is None and start <= item.date <= end
        ]
        month_expenses = [
            item for item in expenses
            if item.archived_at is None and start <= item.date <= end
        ]
        monthly.append(
            MonthlyReport(
                month=month,
                received_income=sum(
                    (item.amount for item in month_incomes if item.status == EntryStatus.SETTLED),
                    ZERO,
                ),
                paid_expenses=sum(
                    (item.amount for item in month_expenses if item.status == EntryStatus.SETTLED),
                    ZERO,
                ),
                expected_income=sum(
                    (item.amount for item in month_incomes if item.status == EntryStatus.PENDING),
                    ZERO,
                ),
                pending_expenses=sum(
                    (item.amount for item in month_expenses if item.status == EntryStatus.PENDING),
                    ZERO,
                ),
            )
        )

    in_range = set(months)
    received = sum((item.received_income for item in monthly), ZERO)
    paid = sum((item.paid_expenses for item in monthly), ZERO)
    expected = sum((item.expected_income for item in monthly), ZERO)
    pending = sum((item.pending_expenses for item in monthly), ZERO)
    category_names = {category.id: category.name for category in categories}
    expense_totals: dict[str, Decimal] = {}
    for item in expenses:
        if (
            item.archived_at is None
            and item.status == EntryStatus.SETTLED
            and item.date.strftime("%Y-%m") in in_range
        ):
            expense_totals[item.category_id] = (
                expense_totals.get(item.category_id, ZERO) + item.amount
            )
    by_category = [
        CategoryReport(
            category_id=category_id,
            category_name=category_names.get(category_id, "Categoria arquivada"),
            amount=amount,
        )
        for category_id, amount in expense_totals.items()
    ]
    by_category.sort(key=lambda item: item.amount, reverse=True)

    return ReportSummary(
        start_month=start_month,
        end_month=end_month,
        received_income=received,
        paid_expenses=paid,
        balance=received - paid,
        expected_income=expected,
        pending_expenses=pending,
        monthly=monthly,
        expenses_by_category=by_category,
    )
