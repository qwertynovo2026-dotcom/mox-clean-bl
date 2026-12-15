import pytest

from app.facts_kb import match_facts_deterministically


@pytest.mark.parametrize(
    ("question", "expected_id", "expected_text"),
    [
        ("Расскажите о проекте NewLog и его сервере", "F2_PROD_ARCHITECTURE", "NewLog AI"),
        ("Какие расчёты есть в FrameCAD?", "F6_FRAMECAD", "Выпуск для строительства заблокирован"),
        ("Как бот играет в домино «Пятёрочка»?", "F7_DOMINO", "расклады"),
    ],
)
def test_project_questions(question, expected_id, expected_text):
    answer, confidence, matched = match_facts_deterministically(question)
    assert confidence >= 0.95
    assert matched[0] == expected_id
    assert expected_text in answer


@pytest.mark.parametrize("question", [
    "Какой пиковый RPS выдерживает проект?",
    "Сколько платных подписчиков у FrameCAD и NewLog?",
    "Какая выручка у домино «Пятёрочка»?",
])
def test_missing_project_metrics_need_a_call(question):
    _, confidence, _ = match_facts_deterministically(question)
    assert confidence < 0.95
