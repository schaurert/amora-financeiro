import json
import tempfile
import unittest
from datetime import UTC, date, datetime
from decimal import Decimal
from pathlib import Path

from app.models.finance import (
    BudgetRecord,
    CategoryRecord,
    EntryRecord,
    EntryStatus,
    EntryType,
)
from app.repositories.finance import initialize_data_files
from app.repositories.json_repository import JsonRepository
from app.services.finance import budget_summaries, dashboard_summary, report_summary


class JsonRepositoryTests(unittest.TestCase):
    def test_initialization_creates_default_categories_and_empty_data_files(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            data_directory = Path(directory)

            initialize_data_files(data_directory)

            expected_files = {
                "categorias.json",
                "receitas.json",
                "despesas.json",
                "orcamentos.json",
                "metas.json",
            }
            self.assertEqual({path.name for path in data_directory.iterdir()}, expected_files)
            self.assertEqual(
                len(JsonRepository(data_directory / "categorias.json", CategoryRecord).list()),
                11,
            )
            for name in expected_files - {"categorias.json"}:
                self.assertEqual(json.loads((data_directory / name).read_text(encoding="utf-8")), [])

    def test_round_trips_decimal_without_precision_loss(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "entries.json"
            path.write_text("[]", encoding="utf-8")
            repository = JsonRepository(path, EntryRecord)
            entry = EntryRecord(
                id="entry-1",
                type=EntryType.EXPENSE,
                description="Compra",
                amount=Decimal("1234.56"),
                category_id="food",
                date=date(2026, 11, 12),
                status=EntryStatus.SETTLED,
                created_at=datetime(2026, 11, 12, tzinfo=UTC),
                updated_at=datetime(2026, 11, 12, tzinfo=UTC),
            )

            repository.create(entry)

            self.assertEqual(repository.get("entry-1").amount, Decimal("1234.56"))
            stored = json.loads(path.read_text(encoding="utf-8"))
            self.assertEqual(stored[0]["amount"], "1234.56")

    def test_reports_corrupt_json_instead_of_silently_returning_empty_data(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "entries.json"
            path.write_text("{invalid", encoding="utf-8")
            repository = JsonRepository(path, EntryRecord)

            with self.assertRaisesRegex(RuntimeError, "JSON inválido"):
                repository.list()


class FinanceCalculationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.income = self._entry(
            "salary",
            EntryType.INCOME,
            "Salário",
            "3500.00",
            date(2026, 11, 5),
            EntryStatus.SETTLED,
            "salary-category",
        )
        self.pending_income = self._entry(
            "bonus",
            EntryType.INCOME,
            "Bônus previsto",
            "200.00",
            date(2026, 11, 28),
            EntryStatus.PENDING,
            "salary-category",
        )
        self.paid_expense = self._entry(
            "groceries",
            EntryType.EXPENSE,
            "Mercado",
            "240.50",
            date(2026, 11, 10),
            EntryStatus.SETTLED,
            "food",
        )
        self.pending_expense = self._entry(
            "overdue-bill",
            EntryType.EXPENSE,
            "Conta vencida",
            "80.00",
            date(2026, 11, 1),
            EntryStatus.PENDING,
            "bills",
        )
        self.archived_expense = self._entry(
            "archived",
            EntryType.EXPENSE,
            "Lançamento arquivado",
            "500.00",
            date(2026, 11, 11),
            EntryStatus.SETTLED,
            "food",
            archived_at=datetime(2026, 11, 12, tzinfo=UTC),
        )

    def test_dashboard_separates_settled_expected_and_overdue_values(self) -> None:
        dashboard = dashboard_summary(
            "2026-11",
            [self.income, self.pending_income],
            [self.paid_expense, self.pending_expense, self.archived_expense],
            today=date(2026, 11, 30),
        )

        self.assertEqual(dashboard.received_income, Decimal("3500.00"))
        self.assertEqual(dashboard.paid_expenses, Decimal("240.50"))
        self.assertEqual(dashboard.balance, Decimal("3259.50"))
        self.assertEqual(dashboard.expected_income, Decimal("200.00"))
        self.assertEqual(dashboard.pending_expenses, Decimal("80.00"))
        self.assertEqual(dashboard.overdue_expenses, Decimal("80.00"))
        self.assertEqual(dashboard.overdue_expenses_count, 1)

    def test_budget_summary_counts_paid_and_pending_expenses_separately(self) -> None:
        budget = BudgetRecord(
            id="budget-food",
            category_id="food",
            month="2026-11",
            amount=Decimal("300.00"),
            created_at=datetime(2026, 11, 1, tzinfo=UTC),
            updated_at=datetime(2026, 11, 1, tzinfo=UTC),
        )
        category = CategoryRecord(
            id="food",
            name="Alimentação",
            type=EntryType.EXPENSE,
            color="#B66F80",
            created_at=datetime(2026, 11, 1, tzinfo=UTC),
        )
        pending_food = self._entry(
            "pending-food",
            EntryType.EXPENSE,
            "Compra pendente",
            "30.00",
            date(2026, 11, 20),
            EntryStatus.PENDING,
            "food",
        )

        summary = budget_summaries(
            "2026-11",
            [budget],
            [category],
            [self.paid_expense, pending_food],
        )[0]

        self.assertEqual(summary.spent_amount, Decimal("240.50"))
        self.assertEqual(summary.pending_amount, Decimal("30.00"))
        self.assertEqual(summary.remaining_amount, Decimal("59.50"))
        self.assertEqual(summary.percent_used, Decimal("80.17"))

    def test_report_includes_empty_months_and_expense_categories(self) -> None:
        category = CategoryRecord(
            id="food",
            name="Alimentação",
            type=EntryType.EXPENSE,
            color="#B66F80",
            created_at=datetime(2026, 11, 1, tzinfo=UTC),
        )

        report = report_summary(
            "2026-10",
            "2026-11",
            [self.income, self.pending_income],
            [self.paid_expense, self.pending_expense],
            [category],
        )

        self.assertEqual([item.month for item in report.monthly], ["2026-10", "2026-11"])
        self.assertEqual(report.monthly[0].received_income, Decimal("0.00"))
        self.assertEqual(report.received_income, Decimal("3500.00"))
        self.assertEqual(report.expenses_by_category[0].category_name, "Alimentação")
        self.assertEqual(report.expenses_by_category[0].amount, Decimal("240.50"))

    @staticmethod
    def _entry(
        entry_id: str,
        entry_type: EntryType,
        description: str,
        amount: str,
        entry_date: date,
        entry_status: EntryStatus,
        category_id: str,
        archived_at: datetime | None = None,
    ) -> EntryRecord:
        timestamp = datetime.combine(entry_date, datetime.min.time(), UTC)
        return EntryRecord(
            id=entry_id,
            type=entry_type,
            description=description,
            amount=Decimal(amount),
            category_id=category_id,
            date=entry_date,
            status=entry_status,
            created_at=timestamp,
            updated_at=timestamp,
            archived_at=archived_at,
        )


if __name__ == "__main__":
    unittest.main()
