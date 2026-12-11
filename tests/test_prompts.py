"""Unit and regression tests for V1/V2 prompt construction, label consistency, and JSON parsing."""

import json
import pytest

from app.config import GraderConfig
from app.grader import HybridASAGGrader
from app.models import MetricScores


def _make_grader(prompt_version: str = "v1", label_thresholds=(45.0, 75.0)) -> HybridASAGGrader:
    """Create a HybridASAGGrader instance without loading HF weights for fast unit tests."""
    g = HybridASAGGrader.__new__(HybridASAGGrader)
    g.config = GraderConfig(
        prompt_version=prompt_version,
        label_thresholds=label_thresholds,
        skip_llm=True,
        verbose=False,
    )
    g.verbose = False
    g.THRESHOLDS = g.config.thresholds.copy()
    g.KEYWORD_SIMILARITY_THRESHOLD = g.config.keyword_similarity_threshold
    g.MIN_WORDS_FOR_FULL_ANALYSIS = g.config.min_words_for_full_analysis
    return g


EXPECTED_CASE1_V1_PROMPT = '''<|im_start|>system
You are a grading assistant. Provide specific, actionable feedback. Output ONLY valid JSON.
<|im_end|>
<|im_start|>user
Grade this student answer with SPECIFIC feedback.

Question: "Explain the main difference between a Stack and a Queue."
Reference Answer: "A Stack follows the Last-In-First-Out (LIFO) principle, while a Queue follows First-In-First-Out (FIFO)."
Student Answer: "A Stack uses LIFO, meaning the first item added is the first one removed. A Queue uses FIFO."

Analysis:
- Grade: Partially Correct
- Issues: Missing key terms: principle, follows fifo
- Missing Keywords: principle, follows fifo

Requirements for your response:
1. explanation: Explain what is wrong or right, referencing specific parts of the student's answer
2. suggestion: Give SPECIFIC advice on how to improve, including what words/concepts to add or correct

Output JSON:
{"tags": ["Partially Correct", "Missing Concepts"], "explanation": "specific explanation referencing student answer", "suggestion": "specific improvement advice"}
<|im_end|>
<|im_start|>assistant
{"tags": ["Partially Correct", "Missing Concepts"], "explanation": "'''


def test_v1_prompt_byte_for_byte_regression_case1():
    """V1 prompt for Case 1 must match experiments/results/robustness/v1_v2_llm_comparison.md byte-for-byte."""
    g = _make_grader(prompt_version="v1")
    m = MetricScores(
        semantic_score=0.8563768863677979,
        coverage_score=0.6,
        missing_keywords=["principle", "follows fifo"],
        formality_score=0.9999212026596069,
        grammar_score=0.8975523710250854,
        logic_score=1.0,
        logic_details={
            "contradiction": 0.0025503579527139664,
            "entailment": 0.991626501083374,
            "neutral": 0.005823144689202309,
            "backward_entailment": 0.8922469615936279,
            "backward_contradiction": 0.10131716728210449,
            "backward_neutral": 0.006435825955122709,
        },
        final_grade=84.82,
    )
    prompt = g._build_prompt(
        "",
        "Explain the main difference between a Stack and a Queue.",
        "A Stack follows the Last-In-First-Out (LIFO) principle, while a Queue follows First-In-First-Out (FIFO).",
        "A Stack uses LIFO, meaning the first item added is the first one removed. A Queue uses FIFO.",
        m,
    )
    assert prompt == EXPECTED_CASE1_V1_PROMPT


@pytest.mark.parametrize(
    "thresholds,grade,expected_label,expected_tag",
    [
        ((36.0, 67.0), 81.04, "correct", "Correct"),      # Case 3 Beetle (previously Partially Correct in V1)
        ((36.0, 67.0), 46.49, "partial", "Partially Correct"),  # Case 4 Beetle (previously Incorrect in V1)
        ((36.0, 67.0), 72.22, "correct", "Correct"),      # Case 4b Beetle (previously Partially Correct in V1)
        ((36.0, 67.0), 35.99, "incorrect", "Incorrect"),
        ((36.0, 67.0), 36.00, "partial", "Partially Correct"),
        ((36.0, 67.0), 67.00, "correct", "Correct"),
        ((40.0, 62.0), 82.85, "correct", "Correct"),      # Case 1 Mohler
        ((40.0, 66.0), 78.36, "correct", "Correct"),      # Case 2 SciEntsBank
    ],
)
def test_v2_label_consistency_with_numeric_grade(thresholds, grade, expected_label, expected_tag):
    """V2 prompt label and first JSON tag must always match final_grade under V2 dev thresholds."""
    g = _make_grader(prompt_version="v2", label_thresholds=thresholds)
    # Deliberately set metrics that would cause _assign_tags() to disagree (e.g., high contradiction, poor grammar)
    m = MetricScores(
        semantic_score=0.73,
        coverage_score=1.0,
        missing_keywords=[],
        formality_score=0.99,
        grammar_score=0.18,
        logic_score=0.02,
        logic_details={"contradiction": 0.87, "backward_contradiction": 0.06},
        final_grade=grade,
    )
    prompt = g._build_prompt("", "Q?", "R.", "S.", m)
    assert f"- Final grade: {grade:.2f}/100 (locked; do not change or re-grade)" in prompt
    assert f"- Label: {expected_label}" in prompt
    assert f'"{expected_tag}"' in prompt.split("<|im_start|>assistant\n")[-1]
    tags, label = g._v2_tags(m)
    assert label == expected_label
    assert tags[0] == expected_tag


def test_v2_prompt_flagged_vs_not_flagged():
    """V2 prompt must show criterion gaps when flagged and 'Not flagged' otherwise."""
    g = _make_grader(prompt_version="v2", label_thresholds=(36.0, 67.0))
    m_case3 = MetricScores(
        semantic_score=0.7320,
        coverage_score=1.0000,
        missing_keywords=[],
        formality_score=0.9999,
        grammar_score=0.1778,
        logic_score=0.8077,
        logic_details={"contradiction": 0.0244, "backward_contradiction": 0.0013},
        final_grade=81.04,
    )

    p_unflagged = g._build_prompt("", "Q?", "R.", "S.", m_case3, routing={"flagged": False})
    assert "- Routing: Not flagged" in p_unflagged
    assert "Flagged for teacher review" not in p_unflagged.split("Requirements")[0]
    assert '"teacher_note": ""' in p_unflagged

    p_flagged = g._build_prompt("", "Q?", "R.", "S.", m_case3, routing={"d2_flagged": True, "d3_flagged": True})
    assert "- Routing: Flagged for teacher review (largest criterion gaps: logic 0.81 vs grammar 0.18; coverage 1.00 vs semantic 0.73)" in p_flagged
    assert "semantic=0.73, coverage=1.00, grammar=0.18, formality=1.00, logic=0.81, max_contradiction=0.02" in p_flagged
    assert '"teacher_note": "brief neutral note for teacher citing the criterion gaps"' in p_flagged


def test_parse_llm_response_with_and_without_teacher_note():
    """JSON parsing must handle both V1 (3 keys) and V2 (4 keys with teacher_note), including apostrophes."""
    g = _make_grader(prompt_version="v2", label_thresholds=(36.0, 67.0))
    m = MetricScores(semantic_score=0.8, coverage_score=0.8, grammar_score=0.9, logic_score=0.8, final_grade=81.04)

    # 1. Prefilled V1-style response (no teacher_note, contains apostrophe)
    raw_v1 = (
        "The student's answer is mostly right.\", "
        "\"suggestion\": \"Add more detail about the circuit.\"}"
    )
    fb1 = g._parse_llm_response(raw_v1, metrics=m)
    assert fb1.parse_success is True
    assert fb1.explanation == "The student's answer is mostly right."
    assert fb1.suggestion == "Add more detail about the circuit."
    assert fb1.teacher_note == ""

    # 2. Prefilled V2-style response with non-empty teacher_note
    raw_v2_flagged = (
        "The student's answer references a closed path with the battery.\", "
        "\"suggestion\": \"Refer specifically to bulbs B and C.\", "
        "\"teacher_note\": \"Flagged due to gap between logic (0.81) and grammar (0.18), and coverage (1.00) vs semantic (0.73).\"}"
    )
    fb2 = g._parse_llm_response(raw_v2_flagged, metrics=m, expected_tags=["Correct"])
    assert fb2.parse_success is True
    assert fb2.tags == ["Correct"]
    assert fb2.explanation == "The student's answer references a closed path with the battery."
    assert fb2.suggestion == "Refer specifically to bulbs B and C."
    assert "logic (0.81)" in fb2.teacher_note

    # 3. Full JSON object with empty teacher_note
    raw_full = json.dumps({
        "tags": ["Partially Correct", "Logical Error"],
        "explanation": "The student wrote 'open path' instead of 'closed path'.",
        "suggestion": "Change 'open path' to 'closed path'.",
        "teacher_note": "",
    })
    fb3 = g._parse_llm_response(raw_full, metrics=m, expected_tags=["Partially Correct", "Logical Error"])
    assert fb3.parse_success is True
    assert fb3.tags == ["Partially Correct", "Logical Error"]
    assert fb3.teacher_note == ""
