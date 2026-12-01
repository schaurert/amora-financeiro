from datetime import UTC, datetime
from pathlib import Path

from app.core.config import DATA_DIRECTORY
from app.models.finance import BudgetRecord, CategoryRecord, EntryRecord, GoalRecord
from app.repositories.json_repository import JsonRepository
from app.models.finance import EntryType

categories = JsonRepository(DATA_DIRECTORY / "categorias.json", CategoryRecord)
incomes = JsonRepository(DATA_DIRECTORY / "receitas.json", EntryRecord)
expenses = JsonRepository(DATA_DIRECTORY / "despesas.json", EntryRecord)
budgets = JsonRepository(DATA_DIRECTORY / "orcamentos.json", BudgetRecord)
goals = JsonRepository(DATA_DIRECTORY / "metas.json", GoalRecord)


def initialize_data_files(data_directory: Path = DATA_DIRECTORY) -> None:
    data_directory.mkdir(parents=True, exist_ok=True)
    now = datetime.now(UTC)
    default_categories = [
        CategoryRecord(id="income-salary", name="Salário", type=EntryType.INCOME, color="#789B7B", created_at=now),
        CategoryRecord(id="income-freelance", name="Trabalho extra", type=EntryType.INCOME, color="#91A987", created_at=now),
        CategoryRecord(id="income-other", name="Outras receitas", type=EntryType.INCOME, color="#A8B59A", created_at=now),
        CategoryRecord(id="expense-housing", name="Moradia", type=EntryType.EXPENSE, color="#8D4C61", created_at=now),
        CategoryRecord(id="expense-food", name="Alimentação", type=EntryType.EXPENSE, color="#B66F80", created_at=now),
        CategoryRecord(id="expense-transport", name="Transporte", type=EntryType.EXPENSE, color="#C7927C", created_at=now),
        CategoryRecord(id="expense-health", name="Saúde", type=EntryType.EXPENSE, color="#9A778A", created_at=now),
        CategoryRecord(id="expense-education", name="Educação", type=EntryType.EXPENSE, color="#A58D73", created_at=now),
        CategoryRecord(id="expense-leisure", name="Lazer", type=EntryType.EXPENSE, color="#C48D99", created_at=now),
        CategoryRecord(id="expense-bills", name="Contas da casa", type=EntryType.EXPENSE, color="#8C7781", created_at=now),
        CategoryRecord(id="expense-other", name="Outras despesas", type=EntryType.EXPENSE, color="#A9897A", created_at=now),
    ]
    for filename, model, initial_records in (
        ("categorias.json", CategoryRecord, default_categories),
        ("receitas.json", EntryRecord, []),
        ("despesas.json", EntryRecord, []),
        ("orcamentos.json", BudgetRecord, []),
        ("metas.json", GoalRecord, []),
    ):
        path = data_directory / filename
        if not path.exists():
            JsonRepository(path, model).write_all(initial_records)
