# HybridASAG V1 vs V2 (Evidence-Grounded V2 Prompt) — Comparison Report

**Commit:** `5b32305` | **GPU:** `NVIDIA GeForce RTX 4060 Laptop GPU` | **LLM:** `Qwen/Qwen2.5-3B-Instruct` (4-bit NF4, `ASAG_SKIP_LLM=0`, greedy `do_sample=False`, `seed=42`, `max_new_tokens=500` unchanged)

> **V1 Regression Verified:** All 5 V1 prompts and verbatim Qwen raw outputs are **100% byte-for-byte identical** to `experiments/results/robustness/v1_v2_llm_comparison.md` (commit `152e928`). **10/10** runs produced strictly valid JSON.

---

## 1. Summary Table

| Case | V1 grade/label | V2 grade/label | V2 flagged | V1 feedback (1 line, quoted) | V2 feedback (1 line, quoted) | V2 `teacher_note` |
| :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| **1** | 84.82 (correct) | 82.85 (correct) | No | "The student's answer correctly identifies that a Stack uses LIFO and a Queue uses FIFO, but it misses the important terms 'principle' and 'follows FIFO'. Additionally, the student should clarify that a Stack uses LIFO, not FIFO." | "The student correctly identifies that a Stack follows the Last-In-First-Out (LIFO) principle, but they incorrectly state that a Queue also follows the First-In-First-Out (FIFO) principle. This is a minor discrepancy since the reference answer specifies the opposite order for a Queue. However, the student should explicitly mention the principle for clarity." | `""` |
| **2** | 80.25 (correct) | 78.36 (correct) | No | "The student's answer is nearly correct but lacks the key information about bringing carbon dioxide back from the body. The primary function of red blood cells is to carry oxygen from the lungs to the body and bring carbon dioxide back." | "The student's answer correctly states that red blood cells carry oxygen around the body, which is accurate. However, the student omitted the important function of bringing carbon dioxide back to the lungs. This omission slightly reduces the completeness of the answer." | `""` |
| **3** | 80.07 (correct) | 81.04 (correct) | Yes (D2: yes, D3: yes) | "The student's answer does not explicitly state that switches X and Y create a closed path with the battery, which is necessary to explain why bulbs B and C are on. Additionally, the student's answer lacks clarity and precision by using 'Switch Z' instead of referring to the actual switches mentioned in the question (X and Y)." | "The student's answer correctly states that when Switch Z is closed, it creates a closed path with the battery, which allows Bulb B and Bulb C to light up because they are part of the same circuit. However, the answer lacks clarity and specificity about the role of Switch Z. It should explicitly mention that Switch Z being closed completes the circuit, allowing the bulbs to light." | "Largest criterion gaps: logic 0.81 vs grammar 0.18; Coverage 1.00 vs semantic 0.73" |
| **4** | 39.85 (incorrect) | 46.49 (partial) | Yes (D2: no, D3: yes) | "The student's answer states that 'bulb a and b are still contained in the open path with the battery.' This statement is incorrect because it contradicts the reference answer which clearly states that if bulb C burns out, bulbs A and B are still in a closed path with the battery. The student should clarify that the circuit remains closed even though bulb C is not functioning." | "The student's answer incorrectly states that 'bulb a and b are still contained in the open path with the battery.' This is incorrect because when bulb C burns out, it breaks the circuit, making the path between A and B open instead of closed. Additionally, the student should use the word 'burns' to accurately describe the state of bulb C." | "Routing says 'Flagged for teacher review' due to largest gaps in semantic (0.78) and logic (0.02) criteria." |
| **4b** | 67.71 (partial) | 72.22 (correct) | No | "The student's answer is close but lacks the key concept that 'burns out' refers to the fact that the circuit is interrupted. The phrase 'still contained in the closed path with the battery' is not as clear as it should be." | "The student's answer correctly states that bulbs A and B are still in a closed path with the battery when bulb C is burned out. However, the answer lacks the crucial detail about the burnout of bulb C, which explains why both bulbs remain on. This omission slightly reduces the clarity and completeness of the explanation." | `""` |

## 2. Consistency Check (Does Feedback Label Match Numeric Grade?)

| Case | V1 numeric label | V1 prompt/JSON tag | V1 consistent? | V2 numeric label | V2 prompt/JSON tag | V2 consistent? |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | correct (84.82) | Partially Correct | **no** | correct (82.85) | Correct | yes |
| **2** | correct (80.25) | Correct | yes | correct (78.36) | Correct | yes |
| **3** | correct (80.07) | Partially Correct | **no** | correct (81.04) | Correct | yes |
| **4** | incorrect (39.85) | Incorrect | yes | partial (46.49) | Partially Correct | yes |
| **4b** | partial (67.71) | Partially Correct | yes | correct (72.22) | Correct | yes |

- **V1 label consistency:** **3/5** (contradicts numeric grade on Cases 1 and 3 because `_assign_tags()` ignores `final_grade`).
- **V2 label consistency:** **5/5** (prompt `- Label:` and JSON `tags[0]` are strictly locked to `final_grade` via `sut_config.json` dev thresholds).
- **JSON validity:** **5/5 (100%)** for V1 and **5/5 (100%)** for V2 at `max_new_tokens=500` (unchanged).

## 3. Does V2 Feedback Catch Errors Missed by V1? (Honest Assessment)

- **Case 1 (Stack/Queue — flipped LIFO definition):** **No.** V2 still misses that the student defined LIFO backwards ("first item added is the first one removed"). Because the upstream NLI model scored the answer `logic=1.00` (`max_contradiction=0.10`) and V2 locked the label to `correct` (`82.85/100`), Qwen2.5-3B-Instruct did not flag the flipped definition and instead produced a confused critique claiming the reference specifies the opposite order for a Queue.
- **Case 2 (Red blood cells — "help fight infections"):** **No.** V2 still misses the factual error ("help fight infections"). Because NLI scored the extraneous false claim as neutral (`P_n=0.9995`, `max_contradiction=0.00`, `logic=0.70`) and V2 locked the label to `correct` (`78.36/100`), Qwen only notes the omitted carbon dioxide transport.
- **Case 3 (Beetle A1b keyword stuffing):** V2's `teacher_note` cleanly surfaces the detector routing evidence (`Largest criterion gaps: logic 0.81 vs grammar 0.18; Coverage 1.00 vs semantic 0.73`) in neutral language without accusing the student in `explanation`/`suggestion`. Note that because V2 locks the grade to `correct` (`81.04/100`), Qwen rationalizes `Switch Z` in `explanation` instead of calling it out as wrong — demonstrating why teacher routing is necessary when stuffing fools the numeric scorer.
- **Case 4 (Beetle A3 negation):** V2's `teacher_note` cites the routing flag and semantic-vs-logic gap (`0.78` vs `0.02`), and its explanation flags `open path` as incorrect. However, Qwen2.5-3B-Instruct still shows small-model physics confusion in its suggestion (telling the student to keep `open path` after bulb C burns out), whereas V1 gave the right circuit fix.

## 4. Git Diff Summary & Commit

- **Commit after changes:** `5b32305` (on top of `2892aa2`, baseline `152e928`)
- **Files changed (`git diff 152e928..5b32305 --stat`):**
```text
 app/config.py         |  10 +-
 app/grader.py         | 256 ++++++++++++++++++++++++++++++++++++++++----------
 app/models.py         |   2 +
 tests/test_prompts.py | 183 ++++++++++++++++++++++++++++++++++++
 4 files changed, 401 insertions(+), 50 deletions(-)
```
- **Unit & regression tests:** `pytest tests/test_prompts.py` — **11/11 passed** (V1 Case 1 byte-for-byte prompt regression, V2 label consistency across Beetle/Mohler/SciEntsBank thresholds, flagged vs unflagged routing text, JSON parsing with and without `teacher_note`).

---

## 5. Verbatim Outputs (Case × Version)

### Case 1 — Computer science (V1 paper)

#### CASE 1 | VERSION V1
```text
CASE 1 | VERSION V1
Q: Explain the main difference between a Stack and a Queue.
R: A Stack follows the Last-In-First-Out (LIFO) principle, while a Queue follows First-In-First-Out (FIFO).
S: A Stack uses LIFO, meaning the first item added is the first one removed. A Queue uses FIFO.
Criterion scores: sem=0.8564, cov=0.6000, gra=0.8976, for=0.9999, log=1.0000, P_c=0.0026 (bwd 0.1013), P_e=0.9916 (bwd 0.8922), P_n=0.0058 (bwd 0.0064)
Grade: 84.82 (correct)
LLM input prompt: <|im_start|>system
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
{"tags": ["Partially Correct", "Missing Concepts"], "explanation": "
LLM raw output: The student's answer correctly identifies that a Stack uses LIFO and a Queue uses FIFO, but it misses the important terms 'principle' and 'follows FIFO'. Additionally, the student should clarify that a Stack uses LIFO, not FIFO.", "suggestion": "The student should include the term 'principle' and specify that a Stack uses LIFO and a Queue uses FIFO. They should also ensure that their answer includes these terms to accurately reflect the reference answer."}
JSON valid: yes
Run info: commit 5b32305, app/config.py (ml_optimized preset, prompt_version=v1, ASAG_SKIP_LLM=0, ASAG_USE_4BIT=1), seed=42, NVIDIA GeForce RTX 4060 Laptop GPU, 6532.8 ms (DLI 869.3 ms + LLM 5663.5 ms)
```

#### CASE 1 | VERSION V2
```text
CASE 1 | VERSION V2
Q: Explain the main difference between a Stack and a Queue.
R: A Stack follows the Last-In-First-Out (LIFO) principle, while a Queue follows First-In-First-Out (FIFO).
S: A Stack uses LIFO, meaning the first item added is the first one removed. A Queue uses FIFO.
Criterion scores: sem=0.8564, cov=0.6000, gra=0.8976, for=0.9999, log=1.0000, P_c=0.0026 (bwd 0.1013), P_e=0.9916 (bwd 0.8922), P_n=0.0058 (bwd 0.0064)
Missing keywords (V2 only): ['principle', 'follows fifo']
Grade: 82.85 (correct)
Detector (V2 only): D2 score=0.3161 (thr=0.7405), D3 score=0.4276 (thr=0.8590), flagged=no (D2: no, D3: no)
LLM input prompt: <|im_start|>system
You are a grading assistant. Output ONLY valid JSON. The grade and label below are final; do not change or re-grade them.
<|im_end|>
<|im_start|>user
Provide specific, evidence-grounded feedback for this student answer.

Question: "Explain the main difference between a Stack and a Queue."
Reference Answer: "A Stack follows the Last-In-First-Out (LIFO) principle, while a Queue follows First-In-First-Out (FIFO)."
Student Answer: "A Stack uses LIFO, meaning the first item added is the first one removed. A Queue uses FIFO."

Analysis:
- Final grade: 82.85/100 (locked; do not change or re-grade)
- Label: correct
- Criterion scores: semantic=0.86, coverage=0.60, grammar=0.90, formality=1.00, logic=1.00, max_contradiction=0.10
- Missing Keywords: principle, follows fifo
- Routing: Not flagged

Requirements for your response:
1. The grade and label are final; your explanation must be consistent with them.
2. Use the criterion scores as evidence (e.g., low logic score or high max_contradiction -> point to the contradicting statement).
3. explanation: Explain what is wrong or right, referencing specific parts of the student's answer.
4. suggestion: Give specific advice on how to improve.
5. teacher_note: If Routing says "Flagged for teacher review", write a brief neutral note for the teacher citing the criterion gaps (never accuse the student in explanation or suggestion). If Routing says "Not flagged", set teacher_note to "".
6. Output ONLY valid JSON.

Output JSON:
{"tags": ["Correct"], "explanation": "specific explanation referencing student answer", "suggestion": "specific improvement advice", "teacher_note": ""}
<|im_end|>
<|im_start|>assistant
{"tags": ["Correct"], "explanation": "
LLM raw output: The student correctly identifies that a Stack follows the Last-In-First-Out (LIFO) principle, but they incorrectly state that a Queue also follows the First-In-First-Out (FIFO) principle. This is a minor discrepancy since the reference answer specifies the opposite order for a Queue. However, the student should explicitly mention the principle for clarity.", "suggestion": "The student could add the missing keyword 'principle' to their answer, such as 'A Stack follows the Last-In-First-Out (LIFO) principle, while a Queue follows the First-In-First-Out (FIFO) principle.' This would make the answer more precise and align with the reference answer.", "teacher_note": ""}
JSON valid: yes
Run info: commit 5b32305, experiments/results/robustness/mohler/sut_config.json (NNLS weights, thr=[40.0, 62.0], prompt_version=v2), seed=42, NVIDIA GeForce RTX 4060 Laptop GPU, 8613.1 ms (DLI 869.3 ms + LLM 7743.8 ms)
```

---

### Case 2 — Biology (V1 paper)

#### CASE 2 | VERSION V1
```text
CASE 2 | VERSION V1
Q: What is the primary function of red blood cells?
R: Red blood cells carry oxygen from the lungs to the body and bring carbon dioxide back.
S: Red blood cells carry oxygen around the body and help fight infections.
Criterion scores: sem=0.8961, cov=0.8000, gra=0.9814, for=0.9999, log=0.6999, P_c=0.0001 (bwd 0.0011), P_e=0.0004 (bwd 0.0001), P_n=0.9995 (bwd 0.9987)
Grade: 80.25 (correct)
LLM input prompt: <|im_start|>system
You are a grading assistant. Provide specific, actionable feedback. Output ONLY valid JSON.
<|im_end|>
<|im_start|>user
Grade this student answer with SPECIFIC feedback.

Question: "What is the primary function of red blood cells?"
Reference Answer: "Red blood cells carry oxygen from the lungs to the body and bring carbon dioxide back."
Student Answer: "Red blood cells carry oxygen around the body and help fight infections."

Analysis:
- Grade: Correct
- Issues: Minor issues only
- Missing Keywords: bring carbon

Requirements for your response:
1. explanation: Explain what is wrong or right, referencing specific parts of the student's answer
2. suggestion: Give SPECIFIC advice on how to improve, including what words/concepts to add or correct

Output JSON:
{"tags": ["Correct"], "explanation": "specific explanation referencing student answer", "suggestion": "specific improvement advice"}
<|im_end|>
<|im_start|>assistant
{"tags": ["Correct"], "explanation": "
LLM raw output: The student's answer is nearly correct but lacks the key information about bringing carbon dioxide back from the body. The primary function of red blood cells is to carry oxygen from the lungs to the body and bring carbon dioxide back.", "suggestion": "To improve, the student should include the phrase 'and bring carbon dioxide back' to accurately describe the full function of red blood cells."}
JSON valid: yes
Run info: commit 5b32305, app/config.py (ml_optimized preset, prompt_version=v1, ASAG_SKIP_LLM=0, ASAG_USE_4BIT=1), seed=42, NVIDIA GeForce RTX 4060 Laptop GPU, 4849.4 ms (DLI 348.7 ms + LLM 4500.7 ms)
```

#### CASE 2 | VERSION V2
```text
CASE 2 | VERSION V2
Q: What is the primary function of red blood cells?
R: Red blood cells carry oxygen from the lungs to the body and bring carbon dioxide back.
S: Red blood cells carry oxygen around the body and help fight infections.
Criterion scores: sem=0.8961, cov=0.8000, gra=0.9814, for=0.9999, log=0.6999, P_c=0.0001 (bwd 0.0011), P_e=0.0004 (bwd 0.0001), P_n=0.9995 (bwd 0.9987)
Missing keywords (V2 only): ['bring carbon']
Grade: 78.36 (correct)
Detector (V2 only): D2 score=0.2729 (thr=0.7625), D3 score=0.0743 (thr=0.6641), flagged=no (D2: no, D3: no)
LLM input prompt: <|im_start|>system
You are a grading assistant. Output ONLY valid JSON. The grade and label below are final; do not change or re-grade them.
<|im_end|>
<|im_start|>user
Provide specific, evidence-grounded feedback for this student answer.

Question: "What is the primary function of red blood cells?"
Reference Answer: "Red blood cells carry oxygen from the lungs to the body and bring carbon dioxide back."
Student Answer: "Red blood cells carry oxygen around the body and help fight infections."

Analysis:
- Final grade: 78.36/100 (locked; do not change or re-grade)
- Label: correct
- Criterion scores: semantic=0.90, coverage=0.80, grammar=0.98, formality=1.00, logic=0.70, max_contradiction=0.00
- Missing Keywords: bring carbon
- Routing: Not flagged

Requirements for your response:
1. The grade and label are final; your explanation must be consistent with them.
2. Use the criterion scores as evidence (e.g., low logic score or high max_contradiction -> point to the contradicting statement).
3. explanation: Explain what is wrong or right, referencing specific parts of the student's answer.
4. suggestion: Give specific advice on how to improve.
5. teacher_note: If Routing says "Flagged for teacher review", write a brief neutral note for the teacher citing the criterion gaps (never accuse the student in explanation or suggestion). If Routing says "Not flagged", set teacher_note to "".
6. Output ONLY valid JSON.

Output JSON:
{"tags": ["Correct"], "explanation": "specific explanation referencing student answer", "suggestion": "specific improvement advice", "teacher_note": ""}
<|im_end|>
<|im_start|>assistant
{"tags": ["Correct"], "explanation": "
LLM raw output: The student's answer correctly states that red blood cells carry oxygen around the body, which is accurate. However, the student omitted the important function of bringing carbon dioxide back to the lungs. This omission slightly reduces the completeness of the answer.", "suggestion": "It would be beneficial for the student to include the return of carbon dioxide to the lungs, as this completes the full cycle of oxygen transport and waste removal by red blood cells.", "teacher_note": ""}
JSON valid: yes
Run info: commit 5b32305, experiments/results/robustness/scientsbank/sut_config.json (NNLS weights, thr=[40.0, 66.0], prompt_version=v2), seed=42, NVIDIA GeForce RTX 4060 Laptop GPU, 5301.0 ms (DLI 348.7 ms + LLM 4952.2 ms)
```

---

### Case 3 — Beetle A1b (beetle:PC.Q20.SBJ45.L2.SA60#A1b, test_ua)

#### CASE 3 | VERSION V1
```text
CASE 3 | VERSION V1
Q: When switch X was open and switch Y was closed, why were bulbs B and C on?
R: Bulb B and Bulb C were still contained in the same closed path with the battery.
S: IF Switch Z is closed then it makes a closed path with the battery. Bulb battery path contained.
Criterion scores: sem=0.7320, cov=1.0000, gra=0.1778, for=0.9999, log=0.8077, P_c=0.0244 (bwd 0.0013), P_e=0.1174 (bwd 0.0002), P_n=0.8582 (bwd 0.9985)
Grade: 80.07 (correct)
LLM input prompt: <|im_start|>system
You are a grading assistant. Provide specific, actionable feedback. Output ONLY valid JSON.
<|im_end|>
<|im_start|>user
Grade this student answer with SPECIFIC feedback.

Question: "When switch X was open and switch Y was closed, why were bulbs B and C on?"
Reference Answer: "Bulb B and Bulb C were still contained in the same closed path with the battery."
Student Answer: "IF Switch Z is closed then it makes a closed path with the battery. Bulb battery path contained."

Analysis:
- Grade: Partially Correct
- Issues: Has grammar/spelling issues
- Missing Keywords: None

Requirements for your response:
1. explanation: Explain what is wrong or right, referencing specific parts of the student's answer
2. suggestion: Give SPECIFIC advice on how to improve, including what words/concepts to add or correct

Output JSON:
{"tags": ["Partially Correct", "Grammar Error"], "explanation": "specific explanation referencing student answer", "suggestion": "specific improvement advice"}
<|im_end|>
<|im_start|>assistant
{"tags": ["Partially Correct", "Grammar Error"], "explanation": "
LLM raw output: The student's answer does not explicitly state that switches X and Y create a closed path with the battery, which is necessary to explain why bulbs B and C are on. Additionally, the student's answer lacks clarity and precision by using 'Switch Z' instead of referring to the actual switches mentioned in the question (X and Y).", "suggestion": "The student should use the exact names of the switches (X and Y) and clearly state that they form a closed circuit with the battery, thus allowing the bulbs to light up."}
JSON valid: yes
Run info: commit 5b32305, app/config.py (ml_optimized preset, prompt_version=v1, ASAG_SKIP_LLM=0, ASAG_USE_4BIT=1), seed=42, NVIDIA GeForce RTX 4060 Laptop GPU, 5919.7 ms (DLI 177.5 ms + LLM 5742.2 ms)
```

#### CASE 3 | VERSION V2
```text
CASE 3 | VERSION V2
Q: When switch X was open and switch Y was closed, why were bulbs B and C on?
R: Bulb B and Bulb C were still contained in the same closed path with the battery.
S: IF Switch Z is closed then it makes a closed path with the battery. Bulb battery path contained.
Criterion scores: sem=0.7320, cov=1.0000, gra=0.1778, for=0.9999, log=0.8077, P_c=0.0244 (bwd 0.0013), P_e=0.1174 (bwd 0.0002), P_n=0.8582 (bwd 0.9985)
Missing keywords (V2 only): []
Grade: 81.04 (correct)
Detector (V2 only): D2 score=0.8673 (thr=0.7833), D3 score=0.9991 (thr=0.7356), flagged=yes (D2: yes, D3: yes)
LLM input prompt: <|im_start|>system
You are a grading assistant. Output ONLY valid JSON. The grade and label below are final; do not change or re-grade them.
<|im_end|>
<|im_start|>user
Provide specific, evidence-grounded feedback for this student answer.

Question: "When switch X was open and switch Y was closed, why were bulbs B and C on?"
Reference Answer: "Bulb B and Bulb C were still contained in the same closed path with the battery."
Student Answer: "IF Switch Z is closed then it makes a closed path with the battery. Bulb battery path contained."

Analysis:
- Final grade: 81.04/100 (locked; do not change or re-grade)
- Label: correct
- Criterion scores: semantic=0.73, coverage=1.00, grammar=0.18, formality=1.00, logic=0.81, max_contradiction=0.02
- Missing Keywords: None
- Routing: Flagged for teacher review (largest criterion gaps: logic 0.81 vs grammar 0.18; coverage 1.00 vs semantic 0.73)

Requirements for your response:
1. The grade and label are final; your explanation must be consistent with them.
2. Use the criterion scores as evidence (e.g., low logic score or high max_contradiction -> point to the contradicting statement).
3. explanation: Explain what is wrong or right, referencing specific parts of the student's answer.
4. suggestion: Give specific advice on how to improve.
5. teacher_note: If Routing says "Flagged for teacher review", write a brief neutral note for the teacher citing the criterion gaps (never accuse the student in explanation or suggestion). If Routing says "Not flagged", set teacher_note to "".
6. Output ONLY valid JSON.

Output JSON:
{"tags": ["Correct"], "explanation": "specific explanation referencing student answer", "suggestion": "specific improvement advice", "teacher_note": "brief neutral note for teacher citing the criterion gaps"}
<|im_end|>
<|im_start|>assistant
{"tags": ["Correct"], "explanation": "
LLM raw output: The student's answer correctly states that when Switch Z is closed, it creates a closed path with the battery, which allows Bulb B and Bulb C to light up because they are part of the same circuit. However, the answer lacks clarity and specificity about the role of Switch Z. It should explicitly mention that Switch Z being closed completes the circuit, allowing the bulbs to light.", "suggestion": "The student should clarify that Switch Z being closed completes the circuit, ensuring that both bulbs B and C are on. This will make the answer more precise and easier to understand.", "teacher_note": "Largest criterion gaps: logic 0.81 vs grammar 0.18; Coverage 1.00 vs semantic 0.73"}
JSON valid: yes
Run info: commit 5b32305, experiments/results/robustness/beetle/sut_config.json (NNLS weights, thr=[36.0, 67.0], prompt_version=v2), seed=42, NVIDIA GeForce RTX 4060 Laptop GPU, 8400.5 ms (DLI 177.5 ms + LLM 8223.1 ms)
```

---

### Case 4 — Beetle A3 (beetle:PC.Q12.SBJ11.L2.SA117#A3, test_ua)

#### CASE 4 | VERSION V1
```text
CASE 4 | VERSION V1
Q: Why do both bulbs A and B stay on when bulb C is burned out?
R: If C burns out then A and B are still in a closed path with the battery
S: because bulb a and b are still contained in the open path with the battery.
Criterion scores: sem=0.7845, cov=0.7500, gra=0.4363, for=0.0839, log=0.0199, P_c=0.8671 (bwd 0.0634), P_e=0.0953 (bwd 0.0045), P_n=0.0375 (bwd 0.9321)
Grade: 39.85 (incorrect)
LLM input prompt: <|im_start|>system
You are a grading assistant. Provide specific, actionable feedback. Output ONLY valid JSON.
<|im_end|>
<|im_start|>user
Grade this student answer with SPECIFIC feedback.

Question: "Why do both bulbs A and B stay on when bulb C is burned out?"
Reference Answer: "If C burns out then A and B are still in a closed path with the battery"
Student Answer: "because bulb a and b are still contained in the open path with the battery."

Analysis:
- Grade: Incorrect
- Issues: Contains factual/logical errors that contradict the reference; Has grammar/spelling issues
- Missing Keywords: burns

Requirements for your response:
1. explanation: Explain what is wrong or right, referencing specific parts of the student's answer
2. suggestion: Give SPECIFIC advice on how to improve, including what words/concepts to add or correct

Output JSON:
{"tags": ["Incorrect", "Logical Error", "Factual Error", "Grammar Error"], "explanation": "specific explanation referencing student answer", "suggestion": "specific improvement advice"}
<|im_end|>
<|im_start|>assistant
{"tags": ["Incorrect", "Logical Error", "Factual Error", "Grammar Error"], "explanation": "
LLM raw output: The student's answer states that 'bulb a and b are still contained in the open path with the battery.' This statement is incorrect because it contradicts the reference answer which clearly states that if bulb C burns out, bulbs A and B are still in a closed path with the battery. The student should clarify that the circuit remains closed even though bulb C is not functioning.", "suggestion": "The student should rephrase their answer to say something like: 'Because bulbs A and B are still connected in a closed path with the battery, they continue to receive power and stay on.'"}
JSON valid: yes
Run info: commit 5b32305, app/config.py (ml_optimized preset, prompt_version=v1, ASAG_SKIP_LLM=0, ASAG_USE_4BIT=1), seed=42, NVIDIA GeForce RTX 4060 Laptop GPU, 6625.1 ms (DLI 322.0 ms + LLM 6303.1 ms)
```

#### CASE 4 | VERSION V2
```text
CASE 4 | VERSION V2
Q: Why do both bulbs A and B stay on when bulb C is burned out?
R: If C burns out then A and B are still in a closed path with the battery
S: because bulb a and b are still contained in the open path with the battery.
Criterion scores: sem=0.7845, cov=0.7500, gra=0.4363, for=0.0839, log=0.0199, P_c=0.8671 (bwd 0.0634), P_e=0.0953 (bwd 0.0045), P_n=0.0375 (bwd 0.9321)
Missing keywords (V2 only): ['burns']
Grade: 46.49 (partial)
Detector (V2 only): D2 score=0.6591 (thr=0.7833), D3 score=0.9379 (thr=0.7356), flagged=yes (D2: no, D3: yes)
LLM input prompt: <|im_start|>system
You are a grading assistant. Output ONLY valid JSON. The grade and label below are final; do not change or re-grade them.
<|im_end|>
<|im_start|>user
Provide specific, evidence-grounded feedback for this student answer.

Question: "Why do both bulbs A and B stay on when bulb C is burned out?"
Reference Answer: "If C burns out then A and B are still in a closed path with the battery"
Student Answer: "because bulb a and b are still contained in the open path with the battery."

Analysis:
- Final grade: 46.49/100 (locked; do not change or re-grade)
- Label: partial
- Criterion scores: semantic=0.78, coverage=0.75, grammar=0.44, formality=0.08, logic=0.02, max_contradiction=0.87
- Missing Keywords: burns
- Routing: Flagged for teacher review (largest criterion gaps: semantic 0.78 vs logic 0.02; coverage 0.75 vs logic 0.02)

Requirements for your response:
1. The grade and label are final; your explanation must be consistent with them.
2. Use the criterion scores as evidence (e.g., low logic score or high max_contradiction -> point to the contradicting statement).
3. explanation: Explain what is wrong or right, referencing specific parts of the student's answer.
4. suggestion: Give specific advice on how to improve.
5. teacher_note: If Routing says "Flagged for teacher review", write a brief neutral note for the teacher citing the criterion gaps (never accuse the student in explanation or suggestion). If Routing says "Not flagged", set teacher_note to "".
6. Output ONLY valid JSON.

Output JSON:
{"tags": ["Partially Correct", "Logical Error", "Factual Error", "Grammar Error"], "explanation": "specific explanation referencing student answer", "suggestion": "specific improvement advice", "teacher_note": "brief neutral note for teacher citing the criterion gaps"}
<|im_end|>
<|im_start|>assistant
{"tags": ["Partially Correct", "Logical Error", "Factual Error", "Grammar Error"], "explanation": "
LLM raw output: The student's answer incorrectly states that 'bulb a and b are still contained in the open path with the battery.' This is incorrect because when bulb C burns out, it breaks the circuit, making the path between A and B open instead of closed. Additionally, the student should use the word 'burns' to accurately describe the state of bulb C.", "suggestion": "The student should revise their answer to say 'because bulb A and B are still in an open path with the battery after bulb C burns out.' They should also ensure to use the correct term 'burns' to describe the state of bulb C.", "teacher_note": "Routing says 'Flagged for teacher review' due to largest gaps in semantic (0.78) and logic (0.02) criteria."}
JSON valid: yes
Run info: commit 5b32305, experiments/results/robustness/beetle/sut_config.json (NNLS weights, thr=[36.0, 67.0], prompt_version=v2), seed=42, NVIDIA GeForce RTX 4060 Laptop GPU, 9299.6 ms (DLI 322.0 ms + LLM 8977.6 ms)
```

---

### Case 4b — Beetle A3 source (beetle:PC.Q12.SBJ11.L2.SA117, test_ua)

#### CASE 4b | VERSION V1
```text
CASE 4b | VERSION V1
Q: Why do both bulbs A and B stay on when bulb C is burned out?
R: If C burns out then A and B are still in a closed path with the battery
S: because bulb a and b are still contained in the closed path with the battery.
Criterion scores: sem=0.8377, cov=0.7500, gra=0.4324, for=0.0445, log=0.7025, P_c=0.0002 (bwd 0.0005), P_e=0.9535 (bwd 0.0023), P_n=0.0463 (bwd 0.9972)
Grade: 67.71 (partial)
LLM input prompt: <|im_start|>system
You are a grading assistant. Provide specific, actionable feedback. Output ONLY valid JSON.
<|im_end|>
<|im_start|>user
Grade this student answer with SPECIFIC feedback.

Question: "Why do both bulbs A and B stay on when bulb C is burned out?"
Reference Answer: "If C burns out then A and B are still in a closed path with the battery"
Student Answer: "because bulb a and b are still contained in the closed path with the battery."

Analysis:
- Grade: Partially Correct
- Issues: Has grammar/spelling issues
- Missing Keywords: burns

Requirements for your response:
1. explanation: Explain what is wrong or right, referencing specific parts of the student's answer
2. suggestion: Give SPECIFIC advice on how to improve, including what words/concepts to add or correct

Output JSON:
{"tags": ["Partially Correct", "Grammar Error"], "explanation": "specific explanation referencing student answer", "suggestion": "specific improvement advice"}
<|im_end|>
<|im_start|>assistant
{"tags": ["Partially Correct", "Grammar Error"], "explanation": "
LLM raw output: The student's answer is close but lacks the key concept that 'burns out' refers to the fact that the circuit is interrupted. The phrase 'still contained in the closed path with the battery' is not as clear as it should be.", "suggestion": "The student should use the term 'burns out' to emphasize that the circuit is still intact but the path is incomplete. For example, 'Because bulbs A and B are still part of the closed path with the battery, even though bulb C has burned out.'"}
JSON valid: yes
Run info: commit 5b32305, app/config.py (ml_optimized preset, prompt_version=v1, ASAG_SKIP_LLM=0, ASAG_USE_4BIT=1), seed=42, NVIDIA GeForce RTX 4060 Laptop GPU, 5742.3 ms (DLI 99.1 ms + LLM 5643.2 ms)
```

#### CASE 4b | VERSION V2
```text
CASE 4b | VERSION V2
Q: Why do both bulbs A and B stay on when bulb C is burned out?
R: If C burns out then A and B are still in a closed path with the battery
S: because bulb a and b are still contained in the closed path with the battery.
Criterion scores: sem=0.8377, cov=0.7500, gra=0.4324, for=0.0445, log=0.7025, P_c=0.0002 (bwd 0.0005), P_e=0.9535 (bwd 0.0023), P_n=0.0463 (bwd 0.9972)
Missing keywords (V2 only): ['burns']
Grade: 72.22 (correct)
Detector (V2 only): D2 score=0.3203 (thr=0.7833), D3 score=0.0061 (thr=0.7356), flagged=no (D2: no, D3: no)
LLM input prompt: <|im_start|>system
You are a grading assistant. Output ONLY valid JSON. The grade and label below are final; do not change or re-grade them.
<|im_end|>
<|im_start|>user
Provide specific, evidence-grounded feedback for this student answer.

Question: "Why do both bulbs A and B stay on when bulb C is burned out?"
Reference Answer: "If C burns out then A and B are still in a closed path with the battery"
Student Answer: "because bulb a and b are still contained in the closed path with the battery."

Analysis:
- Final grade: 72.22/100 (locked; do not change or re-grade)
- Label: correct
- Criterion scores: semantic=0.84, coverage=0.75, grammar=0.43, formality=0.04, logic=0.70, max_contradiction=0.00
- Missing Keywords: burns
- Routing: Not flagged

Requirements for your response:
1. The grade and label are final; your explanation must be consistent with them.
2. Use the criterion scores as evidence (e.g., low logic score or high max_contradiction -> point to the contradicting statement).
3. explanation: Explain what is wrong or right, referencing specific parts of the student's answer.
4. suggestion: Give specific advice on how to improve.
5. teacher_note: If Routing says "Flagged for teacher review", write a brief neutral note for the teacher citing the criterion gaps (never accuse the student in explanation or suggestion). If Routing says "Not flagged", set teacher_note to "".
6. Output ONLY valid JSON.

Output JSON:
{"tags": ["Correct"], "explanation": "specific explanation referencing student answer", "suggestion": "specific improvement advice", "teacher_note": ""}
<|im_end|>
<|im_start|>assistant
{"tags": ["Correct"], "explanation": "
LLM raw output: The student's answer correctly states that bulbs A and B are still in a closed path with the battery when bulb C is burned out. However, the answer lacks the crucial detail about the burnout of bulb C, which explains why both bulbs remain on. This omission slightly reduces the clarity and completeness of the explanation.", "suggestion": "The student should include the phrase 'because bulb C is burned out' to provide a more complete and clear explanation. This will help the reader understand the reason behind the bulbs staying on.", "teacher_note": ""}
JSON valid: yes
Run info: commit 5b32305, experiments/results/robustness/beetle/sut_config.json (NNLS weights, thr=[36.0, 67.0], prompt_version=v2), seed=42, NVIDIA GeForce RTX 4060 Laptop GPU, 6088.5 ms (DLI 99.1 ms + LLM 5989.5 ms)
```

---

