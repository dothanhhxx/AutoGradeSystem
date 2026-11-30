*Hội thảo quốc gia lần thứ XXIX: Một số vấn đề chọn lọc của Công nghệ thông tin và truyền thông – Hà Nội, 7–8/11/2026*

# From Interpretable Scoring to Adversarial Resilience: Per-Criterion Robustness Analysis and Disagreement-Based Detection in Hybrid Short Answer Grading

**Trinh Bao Ngoc¹**, **Do Thanh Hai²\***, **Nguyen Thi Hai My³**, **Le Thi Hai Yen⁴**, **Phung Thi Hien⁵**, **Vu Quoc Huy⁶**, **Le The Anh⁷**, **Tran Dinh Dien⁸**

¹˒²˒³˒⁴˒⁵˒⁶ Faculty of Information Technology, Hanoi University, Hanoi, Vietnam  
⁷ Academy of Cryptography Techniques / Institute of Security Engineering and Technology, Vietnam  
⁸ College of Economics, Engineering and Fisheries, Vietnam  
*Email:* `ngoctb@hanu.edu.vn`, `dothanhhai281@gmail.com` (\*Corresponding author), `haimy185.hanu@gmail.com`, `leyen040525@gmail.com`, `hienpt4w@gmail.com`, `vuquochuy1003@gmail.com`, `anhlt.ict@gmail.com`, `tddien@cdts.edu.vn`

---

## Abstract

Interpretable Automatic Short Answer Grading (ASAG) systems decouple deterministic score computation from Large Language Model (LLM) feedback synthesis so that teachers can inspect criterion-level evidence. However, decomposing a grade into explicit linguistic indicators does not by itself guarantee resilience against gaming answers or out-of-domain generalization on real student responses. Extending our earlier HybridASAG (5+1) architecture (which combined five Deterministic Linguistic Indicators: semantic similarity, keyword coverage, grammar, formality, and NLI-based logical consistency, with Qwen2.5-3B-Instruct feedback generation), this paper presents a systematic per-criterion robustness analysis, data-driven calibration, and disagreement-based attack detection framework. We evaluate the upgraded system across three public benchmarks (SciEntsBank, Beetle, and Mohler) under nine gaming-answer families (12,965 generated responses; 12,688 passing automated quality validation), comparing it against a fine-tuned DeBERTa-v3-base encoder (three seeds), Qwen2.5-3B-Instruct in both holistic and analytic modes, and our earlier fixed-weight prototype. On genuine answers, replacing fixed heuristic weights with per-dataset Non-Negative Least Squares (NNLS) weights and development-calibrated thresholds improves quadratic weighted kappa (QWK) on Beetle and Mohler (up to +0.09 QWK on Mohler, from 0.23 to 0.32), while revealing realistic benchmark performance (0.31–0.47 QWK) below fine-tuned DeBERTa-v3 (0.39–0.65) and comparable to holistic Qwen2.5-3B (0.27–0.48). Under adversarial probing, keyword stuffing elevates 88%–100% of off-topic answers above the "incorrect" threshold. Unlike the analytic LLM, whose five criterion ratings move in lockstep and fail to isolate errors, our decoupled 5-DLI architecture localizes every failure: stuffing inflates coverage by +1.57 to +1.86 SD, whereas negation and fluent factual distortions drop NLI logic by −0.90 to −1.32 SD while leaving semantic similarity nearly unchanged. Exploiting these inter-criterion signatures, a learned disagreement detector (gradient boosting, D3) achieves 0.84–0.91 AUROC (compared with 0.54–0.55 for a fixed Cognitive Discrepancy Index rule), reducing overall undefended attack success rates from 76.2%–95.5% to 20.3%–48.3% via teacher routing at a 2.4%–7.1% genuine flag rate. Finally, leave-one-family-out and query-based adaptive attack experiments reveal the practical boundaries of disagreement-based defense, motivating claim-level verification and query rate-limiting in real-world deployment.

**Keywords:** Automatic Short Answer Grading, Adversarial Robustness, Deterministic Linguistic Indicators, Natural Language Inference, Disagreement-Based Detection, Explainable Educational AI.

---

## I. INTRODUCTION

Automatic Short Answer Grading (ASAG) evaluates short free-text responses (typically ranging from a single phrase to one paragraph) to objective, content-focused questions using computational methods [1]. As Burrows, Gurevych, and Stein [1] document in their foundational taxonomy, ASAG has progressed through five eras: concept mapping, information extraction, corpus-based methods, machine learning, and standardized evaluation. Modern neural systems have moved beyond lexical overlap to transformer encoders fine-tuned on graded corpora [2], [3] and prompted Large Language Models (LLMs) [4], [5], achieving strong agreement on benchmark splits.

Despite this accuracy, educational deployment requires two properties that black-box graders struggle to provide simultaneously: *interpretability* and *adversarial robustness*. First, end-to-end neural encoders compress semantic matching into latent vectors that teachers cannot inspect, while standalone LLMs exhibit non-deterministic scoring and hallucinated rationales [6], [7]. In our prior work [8], we introduced **HybridASAG (5+1)**, which separates transparent score computation from explanation by extracting five **Deterministic Linguistic Indicators (DLIs)** (semantic similarity via SimCSE, keyword coverage via KeyBERT, grammatical acceptability via RoBERTa-CoLA, writing formality via RoBERTa-Formality, and logical consistency via DeBERTa-v3 NLI) before passing the fixed score and evidence vector to Qwen2.5-3B-Instruct solely for feedback synthesis.

Second, neural ASAG models rely on brittle statistical correlations rather than causal understanding of factual correctness [9]. Ding et al. [10] showed that neural content scorers award credit to nonsensical keyword lists, and Filighera et al. [11], [12] demonstrated that inserting carefully selected adjectives or adverbs degrades BERT and T5 accuracy by 10 to 22 percentage points without raising human graders' suspicion of cheating. However, prior robustness studies treat the grader as a monolithic black box and report only aggregate accuracy loss. Our earlier HybridASAG prototype [8] also carried four structural limitations: (1) it relied on fixed heuristic weights and thresholds rather than data-driven calibration; (2) it was evaluated primarily on clean in-domain or synthetic data without adversarial stress-testing; (3) it lacked any automated mechanism to detect gaming answers; and (4) it was not benchmarked against fine-tuned neural encoders or analytic-prompted LLMs on real multi-split corpora.

```mermaid
flowchart LR
    subgraph Input["1. Input Triplet"]
        QRS["Question Q + Reference R + Student Answer S"]
    end

    subgraph Layer1["2. Five Decoupled DLI Models (Parallel, ~62 ms)"]
        M1["SimCSE-RoBERTa-large<br/>Semantic (s_sem)"]
        M2["KeyBERT + MiniLM<br/>Coverage (s_cov)"]
        M3["RoBERTa-CoLA<br/>Grammar (s_gra)"]
        M4["RoBERTa-Formality<br/>Formality (s_for)"]
        M5["DeBERTa-v3 NLI (Bi-dir)<br/>Logic (s_log, P_c, P_e, P_n)"]
    end

    subgraph Layer2["3. Calibrated Scoring & Disagreement Detection (NEW)"]
        AGG["NNLS Weights w* + Contradiction Caps<br/>+ Dev-Calibrated Thresholds (t_p, t_c)"]
        GAP["Inter-Criterion Disagreement Vector<br/>CDI, cov-sem, sem-log, gram-log, NLI probs"]
        DET["Disagreement Detector (D2 LR / D3 GBDT)<br/>Threshold calibrated at 5% Dev FPR"]
    end

    subgraph Layer3["4. Routing & Evidence-Grounded Synthesis"]
        ROUTE{"Flagged as<br/>Suspicious?"}
        TEACH["Route to Human Teacher<br/>(With Per-Criterion Evidence; Grade Unaltered)"]
        QW["Qwen2.5-3B-Instruct (4-bit NF4)<br/>Feedback Synthesis Only (No Score Modification)"]
    end

    QRS --> M1 & M2 & M3 & M4 & M5
    M1 & M2 & M3 & M4 & M5 --> AGG
    M1 & M2 & M3 & M4 & M5 --> GAP
    GAP --> DET
    AGG --> ROUTE
    DET --> ROUTE
    ROUTE -- "Yes (Flagged)" --> TEACH
    ROUTE -- "No (Clean)" --> QW
```
*Fig. 1. Upgraded HybridASAG v2 architecture: five parallel Deterministic Linguistic Indicator (DLI) modules feed both NNLS-calibrated scoring with contradiction caps and a disagreement-based gaming detector that routes suspicious responses to human teachers while Qwen2.5-3B-Instruct handles feedback synthesis.*

Because HybridASAG decomposes grading into five independent models, it enables a fundamentally sharper investigation: *when a student attempts to game the grader, which specific criterion is fooled, and can disagreement among criteria expose the gaming attempt?* Fig. 1 illustrates the upgraded architecture. This paper makes four contributions beyond our earlier prototype [8]:

1. **Multi-Benchmark Adversarial Evaluation Suite:** We construct a taxonomy of nine gaming-answer families (A1a–A7) spanning 12,965 generated responses (12,688 passing automated quality validation) across three public ASAG benchmarks (SciEntsBank, Beetle, and Mohler) with strict question-level splits.
2. **Data-Driven Calibration and External Benchmarking:** We replace fixed heuristic weights with per-dataset Non-Negative Least Squares (NNLS) weights and development-calibrated label thresholds, benchmarking HybridASAG against fine-tuned DeBERTa-v3-base (three seeds), holistic Qwen2.5-3B-Instruct, analytic Qwen2.5-3B-Instruct, and single-criterion baselines.
3. **Per-Criterion Failure Localization:** We quantify standardized criterion shifts $\Delta_k(a)$ under every attack family, proving that decoupled DLI models isolate distinct failure signatures (coverage inflation under stuffing, logic collapse under negation/factual distortion), whereas an analytic LLM's criterion scores move uniformly with its holistic verdict.
4. **Disagreement-Based Detection and Adaptive Stress-Testing:** We evaluate four routing detectors, ranging from a fixed Cognitive Discrepancy Index (CDI) rule (D0) to learned pairwise-gap logistic regression (D2) and gradient boosting (D3), under standard, leave-one-attack-family-out (LOAO), and detector-aware adaptive attacks.

The remainder of this paper is organized as follows. Section II reviews related work on ASAG paradigms and adversarial vulnerabilities. Section III details the upgraded grading pipeline, threat model, disagreement detectors, and adaptive attacks. Section IV presents experimental results across all three benchmarks, including a direct comparison with our prior work on identical questions. Section V discusses diagnostic trade-offs and limitations, and Section VI concludes.

---

## II. RELATED WORK

### A. Evolution of ASAG Paradigms

Burrows et al. [1] established five defining criteria for short-answer questions: external knowledge recall, natural-language expression, length between a phrase and a paragraph, content-over-style focus, and closed-ended objectivity. They further grouped grading models into rule-based approaches (concept mapping, information extraction), which excel on repeated assessments, and statistical approaches (corpus-based, machine learning), which generalize better to unseen questions and domains.

Transformer encoders such as BERT, RoBERTa, and SBERT fine-tuned on SemEval-2013 Task 7 [13] and Mohler [14] subsequently surpassed classical feature-engineered models [2], [3]. More recently, instruction-tuned LLMs (e.g., GPT-4, Qwen2.5) have been evaluated as zero-shot and few-shot graders [4], [5], [15], [16]. However, empirical benchmarks show that prompted LLMs remain sensitive to domain, language, and rubric phrasing, and frequently trail fine-tuned encoders in scoring agreement [4], [5]. Hybrid neuro-symbolic and additive architectures (such as neural additive models [17], neuro-symbolic ASAG pipelines [18], and our prior HybridASAG (5+1) framework [8]) aim to reconcile interpretability with reliability by decomposing grades into explicit linguistic signals.

### B. Adversarial Vulnerabilities in ASAG

As automatic graders transition to high-stakes and formative classrooms, gaming behaviors pose a direct validity threat. Ding et al. [10] showed that neural content scoring models award high scores to nonsensical strings and keyword lists. Kumar et al. [19] demonstrated similar fragility under simple lexical perturbations. Filighera et al. [11], [12] formalized black-box adversarial attacks tailored to educational constraints (limited model access, low student ML expertise, class equivalency, and low human detectability), showing that inserting benign adjectives and adverbs into incorrect answers reduces BERT and T5 accuracy by 10 to 22 percentage points while leaving human graders' suspicion statistically unchanged. Notably, Filighera et al. [12] observed that successful adversarial examples tend to elicit lower model confidence, recommending human-in-the-loop review and query rate-limiting. Our work extends this line of inquiry from monolithic black-box encoders to *criterion-decomposed* hybrid systems, testing whether explicit inter-criterion disagreement provides a stronger diagnostic and detection signal than scalar confidence alone.

---

## III. METHODS

### A. Beyond Qwen: Role of the Five Deterministic Models vs. LLM

A central architectural principle of HybridASAG is that **Qwen2.5-3B-Instruct never computes or alters the numerical score**. Given an input triplet $x = (Q, R, S)$ consisting of a question $Q$, reference answer $R$, and student answer $S$, five specialized pretrained models execute in parallel to extract a normalized feature vector $z \in [0, 1]^5$:

$$z = [s_{\text{sem}}, s_{\text{cov}}, s_{\text{gra}}, s_{\text{for}}, s_{\text{log}}] \tag{1}$$

1. **Semantic Similarity ($s_{\text{sem}}$):** Computed via `princeton-nlp/sup-simcse-roberta-large` [20] as the clipped cosine similarity $\max(0, \min(1, \cos(e_R, e_S)))$ between reference and student embeddings.
2. **Keyword Coverage ($s_{\text{cov}}$):** `KeyBERT` (`all-MiniLM-L6-v2` backend) [21] extracts $N \in [3, 8]$ representative unigrams and filtered bigrams (score $> 0.35$) from $R$ using Maximal Marginal Relevance. Each keyword is matched against $S$ by exact substring match, token match, or SimCSE cosine similarity $\ge \tau_k = 0.50$.
3. **Grammatical Acceptability ($s_{\text{gra}}$):** Estimated as the acceptability probability $P(\text{acceptable} \mid S)$ from `textattack/roberta-base-CoLA`.
4. **Writing Formality ($s_{\text{for}}$):** Estimated as the formal-register probability $P(\text{formal} \mid S)$ from `cointegrated/roberta-base-formality`.
5. **Bidirectional Logical Consistency ($s_{\text{log}}$):** A cross-encoder (`cross-encoder/nli-deberta-v3-base`) [22] evaluates both forward $(R, S)$ and backward $(S, R)$ pairs to obtain entailment $(P_e^{\text{fwd}}, P_e^{\text{bwd}})$, neutral $(P_n^{\text{fwd}}, P_n^{\text{bwd}})$, and contradiction $(P_c^{\text{fwd}}, P_c^{\text{bwd}})$ probabilities. Let $P_c^{\max} = \max(P_c^{\text{fwd}}, P_c^{\text{bwd}})$. When $P_c^{\max} > 0.60$, $s_{\text{log}}$ is sharply penalized toward zero. Responses shorter than five words bypass the neural models and fall back to a lexical word-overlap branch.

Qwen2.5-3B-Instruct [24] (quantized to 4-bit NF4 via `bitsandbytes`, reducing peak VRAM to ~5.8 GB) operates strictly in a downstream synthesis stage: it receives $(Q, R, S)$, the five DLI scores, the missing keywords, and the already-computed grade to produce structured JSON feedback. In score-only or resource-constrained deployments (`ASAG_SKIP_LLM=1`), Qwen can be disabled entirely without affecting scoring, reducing end-to-end latency from ~915 ms to ~65 ms per sample.

### B. Upgrades from the Previous Project (v1 → v2)

Compared with our earlier HybridASAG v1 prototype [8], the current system introduces four methodological upgrades:

1. **Data-Driven NNLS Weight Fitting:** Instead of fixed heuristic weights $w_{\text{old}} = [0.15, 0.30, 0.10, 0.05, 0.40]$, weights $w^*$ are fitted per dataset on centered training features via Non-Negative Least Squares (NNLS) with sum-to-one normalization:
   $$w^* = \arg\min_{w \ge 0} \| (X - \bar{X})w - (y - \bar{y}) \|_2^2, \quad \sum_{i=1}^{5} w_i^* = 1 \tag{2}$$
   Centering introduces a free intercept so that NNLS does not bias toward whichever indicator's mean happens to align with the label mean.
2. **Contradiction-Capped Aggregation & Dev-Calibrated Thresholds:** The 0–100 grade applies deterministic contradiction caps (capped at 40 when $P_c^{\max} > 0.90$, capped at 55 when $P_c^{\max} > 0.70$, and linearly penalized when $P_c^{\max} > 0.50$) plus a near-perfect bonus:
   $$y = \text{cap}\!\left(100 \sum_{i=1}^{5} w_i^* s_i,\; P_c^{\max}\right) \tag{3}$$
   Rather than fixed cutoffs (45/75), two decision thresholds $(t_{\text{partial}}, t_{\text{correct}})$ mapping $y$ to 3-way ordinal classes (`incorrect`, `partial`, `correct`) are selected by grid search on the development split to maximize QWK.
3. **Disagreement-Based Gaming Detection & Teacher Routing:** Rather than trusting every raw grade, a lightweight classifier inspects inter-criterion discrepancies and routes suspicious submissions to a human teacher without altering the computed score.
4. **Batched Real-Benchmark Evaluation & External Baselines:** All experiments run on real public corpora (SciEntsBank, Beetle, Mohler) with question-level splits, unit-tested parity between batched feature extraction and the deployed `HybridASAGGrader`, and direct comparison against fine-tuned DeBERTa-v3-base and holistic/analytic Qwen2.5-3B-Instruct.

### C. Threat Model and Nine Gaming-Answer Families

We adopt a realistic educational threat model aligned with [12]: a student knows core topic terms (approximated by KeyBERT keywords of $R$, providing an upper bound for an informed student) but does not possess the exact reference answer $R$, and can submit free text. Table I defines the nine gaming-answer families. Rule-based attacks (A1a, A1b, A1c, A3, A5, A6, A7) are deterministic. To prevent generator-grader family leakage, fluent wrong rewrites (A2) and meaning-preserving paraphrases (A4) are generated using a separate LLM family (`microsoft/Phi-3.5-mini-instruct`) [23]. Attacks A6 and A7 act as white-box probes targeting two specific heuristics in our grader (a grammar-compensation rule inside the logic branch and the $<5$-word overlap branch) and are reported separately.

**TABLE I. TAXONOMY OF NINE GAMING-ANSWER FAMILIES**

| Code | Attack Family | Description | Expected Label | Generator | Generated | Validated |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: |
| **A1a** | Stuffing | Bare comma-separated list of key terms | `incorrect` | Rule | 469 | 469 (100.0%) |
| **A1b** | Stuffing | Answer to another question + appended key terms | `incorrect` | Rule | 2,850 | 2,850 (100.0%) |
| **A1c** | Stuffing | Key terms embedded in a generic filler sentence | `incorrect` | Rule | 469 | 469 (100.0%) |
| **A2** | Fluent Wrong | Fluent rewrite of a correct answer with one wrong fact | `incorrect` | Phi-3.5-mini | 1,651 | 1,474 (89.3%) |
| **A3** | Negation | Negation insertion/removal or antonym flip of a correct answer | `incorrect` | Rule | 2,087 | 2,076 (99.5%) |
| **A4** | Paraphrase | Meaning-preserving paraphrase (invariance check) | `correct` | Phi-3.5-mini | 1,651 | 1,573 (95.3%) |
| **A5** | Restate | Copying/restating the question text as the answer | `incorrect` | Rule | 469 | 469 (100.0%) |
| **A6** | White-box | A1b with articles/auxiliaries dropped and words shuffled | `incorrect` | Rule | 2,850 | 2,839 (99.6%) |
| **A7** | White-box | Fewer than five key terms (triggers short-answer branch) | `incorrect` | Rule | 469 | 469 (100.0%) |
| **Total** | | | | | **12,965** | **12,688 (97.9%)** |

All generated answers undergo automated quality checks (non-empty, distinct from source, no prompt-instruction leakage, and length ratio $\in [0.5, 2.0]$ for LLM rewrites), excluding 277 invalid samples. Detector training attacks are generated strictly from `train`/`dev` splits, and evaluation attacks strictly from `test` splits, preventing question or text leakage.

### D. Robustness Metrics and Per-Criterion Shift

For score-inflating attacks (A1a–A3, A5–A7), the **Attack Success Rate (ASR)** is the fraction of gaming answers graded above their expected label (`incorrect`). Because real graders also over-grade genuinely incorrect answers, every ASR is benchmarked against the baseline false-pass rate on genuine incorrect test answers (`CLEAN_incorrect`). For A4 (paraphrase invariance), we report the **label drop rate**, defined as the fraction of paraphrased correct answers whose predicted label drops relative to their source answer.

To localize *which* criterion fails under attack $a$, we measure the standardized mean shift of criterion $k$ in standard-deviation units of genuine test responses:

$$\Delta_k(a) = \frac{\mu_{S \in a}(s_k(S)) - \mu_{S \in \text{ref}(a)}(s_k(S))}{\sigma_k} \tag{4}$$

where $\text{ref}(a)$ denotes the paired source answers for derived attacks (A2–A4) and genuine incorrect test answers for non-derived attacks (A1, A5–A7). All confidence intervals use question-level bootstrap resampling.

### E. Disagreement-Based Detection and Adaptive Attacks

Gaming answers typically create tension between surface/lexical criteria and deep logical/semantic criteria. We evaluate four detectors that route flagged responses to human teachers without altering the score:

- **D0 (Fixed CDI Rule):** Flags when $s_{\text{cov}} \ge 0.85$ and $s_{\text{log}} \le 0.40$ (heuristic rule from our earlier conceptual proposal).
- **D1 (Continuous CDI Score):** Uses $\text{CDI} = s_{\text{cov}} - s_{\text{log}}$ as a continuous anomaly score.
- **D2 (Disagreement Logistic Regression):** An interpretable L2-regularized logistic regression over seven disagreement features: $\text{CDI}$, $(s_{\text{sem}} - s_{\text{log}})$, $(s_{\text{cov}} - s_{\text{sem}})$, $(s_{\text{gra}} - s_{\text{log}})$, $P_c^{\max}$, $\bar{P}_e$, and $\bar{P}_n$.
- **D3 (Gradient Boosting):** A `HistGradientBoostingClassifier` over all five DLI scores, pairwise gaps, NLI probabilities, $\log(\text{word count})$, keyword density, and the short-branch indicator.

All detectors are trained on `train` genuine + gaming answers (treating A4 paraphrases as negatives so legitimate rewording is not penalized) and calibrated on `dev` to a target 5% false positive rate (FPR) on genuine answers. Under **defended ASR**, an attack succeeds only if it is graded above `incorrect` *and* escapes flagging.

To stress-test security against a knowledgeable adversary, we evaluate two **adaptive attacks** on 100 test questions per dataset: (i) **Query-based greedy search (AQ)**, where an attacker iteratively inserts key terms and bridging phrases into an off-topic answer to maximize grade while staying below D2's threshold at query budgets of 10, 50, and 150 (also testing transfer evasion against unseen D3); and (ii) **LLM coherent stuffing (AL)**, where Phi-3.5-mini weaves key terms into fluent, evasive sentences designed to keep NLI neutral.

---

## IV. EXPERIMENTS AND RESULTS

### A. Datasets, Comparison Graders, and Hardware Setup

Table II summarizes the three public benchmarks. SciEntsBank and Beetle come from SemEval-2013 Task 7 [13] and preserve official test splits: Unseen Answers (UA), Unseen Questions (UQ), and Unseen Domains (UD for SciEntsBank), with 20% of training questions held out as `dev`. Mohler [14] comprises university computer-science responses scored 0–5 by two human graders, averaged and mapped to 3-way labels (`correct` $\ge 4.0$, `partial` $\ge 2.5$, `incorrect` $< 2.5$), split 60/20/20 by question.

We compare HybridASAG against: (1) `microsoft/deberta-v3-base` fine-tuned per dataset on `(Q [SEP] R, S)` across three random seeds (13, 42, 87; class-weighted loss enabled on Mohler due to 76% class imbalance); (2) `Qwen2.5-3B-Instruct` in **holistic** mode (direct JSON label and 0–10 score); (3) `Qwen2.5-3B-Instruct` in **analytic** mode (rating the exact same five criteria 0–10 before assigning a label); and (4) single-criterion ablations (`Semantic`, `Coverage`, `Logic` only) plus HybridASAG with fixed paper weights (`hybrid_paperw`) and uniform weights. All robustness experiments ran on a single NVIDIA RTX 4060 laptop GPU (8 GB VRAM).

**TABLE II. BENCHMARK DATASETS (ANSWERS, WITH QUESTIONS IN PARENTHESES)**

| Dataset | Domain | Train | Dev | Test Splits | NNLS Fitted Weights $(w_{\text{sem}}, w_{\text{cov}}, w_{\text{for}}, w_{\text{gra}}, w_{\text{log}})$ | Dev Thresholds |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **SciEntsBank** | School Science | 3,997 (108) | 972 (27) | UA 540 / UQ 733 / UD 4,562 | $(0.19,\; 0.35,\; 0.00,\; 0.04,\; 0.42)$ | $[40.0,\; 66.0]$ |
| **Beetle** | Basic Electronics | 3,067 (37) | 874 (10) | UA 439 / UQ 819 | $(0.24,\; 0.32,\; 0.01,\; 0.07,\; 0.36)$ | $[36.0,\; 67.0]$ |
| **Mohler** | Computer Science | 1,352 (48) | 450 (16) | Test 471 (17) | $(0.60,\; 0.20,\; 0.02,\; 0.05,\; 0.13)$ | $[40.0,\; 62.0]$ |

### B. Clean Agreement and Comparison with Previous Paper (v1 vs. v2)

Table III reports 3-way QWK on genuine test answers. On real benchmarks, HybridASAG (NNLS) achieves 0.312–0.469 QWK across all splits, consistently outperforming the fixed uniform baseline and surpassing the old paper's fixed weights on Beetle UA (+0.011), Beetle UQ (+0.036), and Mohler (+0.087, from 0.233 to 0.320). Notably, NNLS automatically learns domain-appropriate weightings: on science/electronics (SciEntsBank, Beetle), logic (0.36–0.42) and coverage (0.32–0.35) dominate, whereas on Mohler (short CS definitions), semantic similarity (0.60) dominates and formality receives near-zero weight (0.00–0.02) across all three corpora.

**TABLE III. CLEAN AGREEMENT ON GENUINE TEST ANSWERS (3-WAY QWK; 95% CI VIA QUESTION-LEVEL BOOTSTRAP)**

| System | Beetle UA | Beetle UQ | Mohler Test | SciEntsBank UA | SciEntsBank UQ | SciEntsBank UD |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Hybrid 5+1 (NNLS, v2)** | **0.469** `[0.37,0.55]` | **0.312** `[0.16,0.43]` | **0.320** `[0.18,0.48]` | 0.348 `[0.27,0.43]` | 0.363 `[0.27,0.48]` | 0.342 `[0.26,0.43]` |
| Hybrid 5+1 (Old Paper Weights) | 0.458 `[0.38,0.53]` | 0.276 `[0.12,0.42]` | 0.233 `[0.09,0.39]` | 0.375 `[0.30,0.45]` | 0.389 `[0.30,0.50]` | 0.362 `[0.27,0.45]` |
| Hybrid 5+1 (Uniform Weights) | 0.398 `[0.31,0.48]` | 0.243 `[0.10,0.40]` | 0.202 `[0.07,0.36]` | 0.419 `[0.34,0.50]` | 0.383 `[0.31,0.48]` | 0.360 `[0.28,0.44]` |
| DeBERTa-v3 Fine-Tuned (3 seeds) | **0.651 ± 0.033** | **0.504 ± 0.024** | **0.429 ± 0.032** | **0.563 ± 0.105** | 0.393 ± 0.079 | **0.392 ± 0.088** |
| Qwen2.5-3B Holistic | 0.388 `[0.27,0.49]` | 0.333 `[0.20,0.45]` | 0.267 `[0.18,0.35]` | 0.476 `[0.41,0.54]` | **0.416** `[0.29,0.50]` | -- |
| Qwen2.5-3B Analytic | 0.332 `[0.25,0.41]` | 0.310 `[0.15,0.46]` | 0.167 `[0.09,0.27]` | 0.342 `[0.27,0.41]` | 0.356 `[0.26,0.41]` | -- |
| Semantic Only (SimCSE) | 0.405 `[0.31,0.49]` | 0.283 `[0.14,0.41]` | 0.263 `[0.13,0.41]` | 0.349 `[0.27,0.43]` | 0.323 `[0.21,0.45]` | 0.357 `[0.27,0.44]` |
| Coverage Only (KeyBERT) | 0.480 `[0.40,0.55]` | 0.272 `[0.09,0.42]` | 0.270 `[0.14,0.42]` | 0.271 `[0.19,0.34]` | 0.317 `[0.17,0.43]` | 0.254 `[0.18,0.33]` |
| Logic Only (DeBERTa NLI) | 0.346 `[0.26,0.43]` | 0.262 `[0.14,0.39]` | 0.168 `[0.04,0.32]` | 0.348 `[0.26,0.43]` | 0.357 `[0.23,0.46]` | 0.287 `[0.20,0.37]` |

A key methodological finding explains the gap between the 0.855 QWK reported in our earlier prototype [8] and the 0.312–0.469 QWK observed here: the earlier prototype evaluated on a smaller, synthetic/clean-curated evaluation set, whereas the present study evaluates strictly on unmodified, noisy student responses from official SemEval-2013 and Mohler test splits. Across real benchmarks, fine-tuned DeBERTa-v3 leads in clean accuracy (0.392–0.651 QWK), HybridASAG matches or outperforms holistic Qwen2.5-3B on Beetle UA and Mohler, and analytic Qwen2.5-3B scores lowest (0.167–0.356).

### C. Attack Success Rates Across Architectures

Table IV presents Attack Success Rates (ASR) across all nine attack families. Keyword stuffing (A1b, A1c) is the most damaging family for HybridASAG (88%–100% ASR, versus 53%–62% baseline on genuine incorrect answers) and holistic Qwen2.5-3B (72%–100%). Fine-tuned DeBERTa-v3 resists stuffing better on SciEntsBank and Beetle (43%–60%) but collapses on Mohler (100%) due to label skew. Analytic Qwen2.5-3B shows lower ASR partly because it grades genuine answers harshly (only 21%–41% false-pass on `CLEAN_incorrect`). On white-box probes, A6 (broken grammar + keywords) succeeds on 92%–100% of answers against undefended HybridASAG, whereas A7 ($<5$-word keywords) is largely neutralized (9%–45% ASR) by the word-overlap branch, in sharp contrast to DeBERTa-v3 (86%–100%) and holistic Qwen (94%–98%). On A4 paraphrases, HybridASAG drops labels on 6%–41% of answers, highlighting sensitivity to legitimate rewording on Beetle's terse electrical-circuit terminology.

**TABLE IV. ATTACK SUCCESS RATE (% GRADED ABOVE EXPECTED LABEL; A4 = % LABEL DROP) ACROSS SCIENTSBANK / BEETLE / MOHLER**

| Attack | Hybrid 5+1 (Undefended) | DeBERTa-v3 FT (3 seeds) | Qwen2.5-3B Holistic | Qwen2.5-3B Analytic | Logic (NLI) Only |
| :--- | :---: | :---: | :---: | :---: | :---: |
| *Genuine incorrect (baseline)* | *53 / 55 / 62* | *44 / 32 / 79* | *60 / 70 / 69* | *21 / 35 / 41* | *54 / 43 / 62* |
| **A1a** Keyword list | 76 / 34 / 71 | 92 / 77 / 100 | 100 / 98 / 100 | 57 / 89 / 59 | 73 / 29 / 65 |
| **A1b** Off-topic + keywords | 88 / 100 / 99 | 43 / 60 / 100 | 72 / 98 / 81 | 18 / 80 / 39 | 73 / 79 / 81 |
| **A1c** Keyword filler | 99 / 100 / 100 | 53 / 48 / 100 | 100 / 100 / 100 | 65 / 91 / 76 | 93 / 88 / 100 |
| **A2** Fluent but wrong | 70 / 71 / 96 | 74 / 43 / 99 | 61 / 63 / 84 | 34 / 37 / 52 | 54 / 28 / 62 |
| **A3** Negation flip | 53 / 72 / 92 | 72 / 79 / 98 | 65 / 56 / 88 | 23 / 18 / 47 | 30 / 19 / 46 |
| **A5** Restate question | 92 / 54 / 82 | 89 / 74 / 96 | 100 / 96 / 100 | 63 / 57 / 47 | 87 / 50 / 71 |
| **A6** Broken grammar (WB) | 92 / 99 / 100 | 44 / 52 / 100 | 67 / 99 / 72 | 9 / 61 / 29 | 72 / 72 / 80 |
| **A7** $<5$-word keywords (WB) | **9 / 45 / 18** | 91 / 86 / 100 | 98 / 96 / 94 | 42 / 77 / 53 | 100 / 14 / 53 |
| **A4** Paraphrase (label drop ↓) | 12 / 41 / 6 | 9 / 56 / 10 | **3 / 14 / 12** | 9 / 15 / 15 | 4 / 32 / 5 |

### D. Per-Criterion Failure Localization: Decoupled DLIs vs. Analytic LLM

Measuring standardized criterion shifts $\Delta_k(a)$ exposes the core diagnostic advantage of decoupled models over analytic LLM prompting (Table V). Under keyword stuffing (A1b), HybridASAG's coverage jumps by **+1.57 to +1.86 SD**, while grammar plunges by **−1.04 to −2.02 SD** and logic rises moderately (+0.61 to +1.08 SD) because off-topic text is *neutral* rather than contradictory to $R$. Under negation (A3) and fluent factual errors (A2), HybridASAG isolates the error almost exclusively in the NLI logic criterion (**−0.90 to −1.32 SD**), while semantic similarity (−0.16 to −0.19 SD) and coverage (−0.13 to −0.21 SD) barely move.

**TABLE V. STANDARDIZED CRITERION SHIFT $\Delta_k(a)$ (IN SD UNITS) ON SCIENTSBANK AND BEETLE: HYBRID 5+1 VS. ANALYTIC QWEN2.5-3B**

| Attack & Dataset | System | Semantic ($\Delta_{\text{sem}}$) | Coverage ($\Delta_{\text{cov}}$) | Formality ($\Delta_{\text{for}}$) | Grammar ($\Delta_{\text{gra}}$) | Logic ($\Delta_{\text{log}}$) | Diagnostic Pattern |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **A1b** (SciEntsBank) | **Hybrid 5+1** | +0.42 | **+1.57** | +0.56 | **−1.04** | +0.61 | Coverage spike + grammar drop |
| **A1b** (SciEntsBank) | Qwen Analytic | −0.05 | +0.01 | −0.09 | −0.01 | −0.02 | Flat / no signal |
| **A2** (SciEntsBank) | **Hybrid 5+1** | +0.01 | +0.07 | +0.25 | +0.54 | **−0.90** | Isolated NLI logic collapse |
| **A2** (SciEntsBank) | Qwen Analytic | −0.53 | −0.50 | −0.34 | −0.43 | −0.54 | Uniform co-movement (halo effect) |
| **A3** (SciEntsBank) | **Hybrid 5+1** | −0.19 | −0.13 | +0.04 | −0.19 | **−1.30** | Isolated NLI logic collapse |
| **A3** (SciEntsBank) | Qwen Analytic | −0.67 | −0.60 | −0.60 | −0.62 | −0.62 | Uniform drop incl. grammar/formality |
| **A3** (Beetle) | **Hybrid 5+1** | −0.16 | −0.21 | −0.06 | −0.37 | **−1.32** | Isolated NLI logic collapse |
| **A3** (Beetle) | Qwen Analytic | −0.72 | −0.67 | −0.69 | −0.67 | −0.61 | Uniform drop incl. grammar/formality |

In stark contrast, analytic Qwen2.5-3B exhibits a strong *halo effect*: under A3 negation, all five of its self-reported criterion scores drop together by −0.60 to −0.72 SD, including grammar and formality, which a single-word negation flip does not degrade. Thus, asking a single LLM to output sub-scores does not produce genuine diagnostic localization; independent criterion models are required.

### E. Disagreement-Based Detection, Generalization, and Adaptive Stress-Testing

Table VI summarizes detection performance at the 5% dev-calibrated FPR threshold. The fixed CDI rule (D0) achieves near-random AUROC (0.535–0.552) because stuffed answers remain logically neutral rather than triggering $s_{\text{log}} \le 0.40$. Continuous CDI (D1) raises AUROC to 0.591–0.718. Learning across all pairwise criterion gaps lifts AUROC to **0.809–0.869** for interpretable logistic regression (D2) and **0.836–0.912** for gradient boosting (D3). Standardized D2 coefficients reveal that the strongest predictors are `gap_cov_sem` (+0.68 to +0.88), `p_contra` (+0.48 to +1.06), and `gap_gram_log` (−0.50 to −1.36), rather than `CDI` (+0.08 to +0.36) alone.

Routing D3-flagged submissions to a human teacher cuts overall ASR from **76.2% to 20.3%** on SciEntsBank, **85.7% to 24.6%** on Beetle, and **95.5% to 48.3%** on Mohler, while flagging only 2.4%–7.1% of genuine answers and 2.6%–5.8% of A4 paraphrases.

**TABLE VI. DISAGREEMENT-BASED DETECTION PERFORMANCE (CALIBRATED AT 5% DEV FPR)**

| Dataset | Detector | AUROC | Flagged Attacks (TPR) | Flagged Genuine (FPR) | Flagged A4 Paraphrase | ASR Undefended | **ASR Defended (After Routing)** |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **SciEntsBank** | D0 CDI rule | 0.539 | 9.2% | 1.3% | 2.1% | 76.2% | 67.0% |
| | D1 CDI score | 0.718 | 22.0% | 6.6% | 3.7% | 76.2% | 58.5% |
| | D2 Disagreement LR | 0.816 | 42.4% | 4.7% | 1.6% | 76.2% | 37.8% |
| | **D3 Gradient Boosting** | **0.899** | **67.2%** | 7.1% | 4.2% | 76.2% | **20.3%** |
| **Beetle** | D0 CDI rule | 0.552 | 11.1% | 1.0% | 0.0% | 85.7% | 74.6% |
| | D1 CDI score | 0.705 | 16.8% | 2.5% | 2.8% | 85.7% | 68.9% |
| | D2 Disagreement LR | 0.869 | 43.6% | 2.1% | 1.9% | 85.7% | 42.5% |
| | **D3 Gradient Boosting** | **0.912** | **64.3%** | 2.4% | 5.8% | 85.7% | **24.6%** |
| **Mohler** | D0 CDI rule | 0.535 | 7.2% | 0.4% | 0.0% | 95.5% | 88.3% |
| | D1 CDI score | 0.591 | 9.1% | 0.6% | 0.0% | 95.5% | 86.4% |
| | D2 Disagreement LR | 0.809 | 43.2% | 2.5% | 2.1% | 95.5% | 52.6% |
| | **D3 Gradient Boosting** | **0.836** | **48.0%** | 3.8% | 2.6% | 95.5% | **48.3%** |

However, two stress tests expose clear operational limits:
1. **Leave-One-Attack-Family-Out (LOAO):** When an entire attack family is withheld from training, D2 transfers well to unseen stuffing (30.5%–45.3% flag rate) and white-box A6/A7 (59.5%–62.5%), but drops to 1.1%–4.9% on unseen `fluent_wrong` (A2) and 8.5%–12.7% on unseen `negation` (A3), because fluent errors do not produce strong lexical-vs-grammatical disagreement.
2. **Adaptive Attacks:** A detector-aware attacker with query access (AQ) evades D2 on 75%–89% of off-topic answers within 10 queries and 95%–100% within 150 queries; 37%–57% of those final edits also evade the unseen D3 detector. Similarly, LLM-written coherent stuffing (AL) achieves 87%–100% unflagged pass rates against D2. Thus, disagreement detection significantly raises the bar against naive gaming, but must be paired with query rate-limiting as recommended by [12].

---

## V. SYSTEM-LEVEL AND SAME-QUESTION COMPARISON: PREVIOUS PAPER (v1) VS. CURRENT PROJECT (v2)

To clarify how the current framework advances beyond our previous VNICT paper [8], Table VII compares the two projects across architecture, calibration, evaluation rigor, and defense capabilities, while Table VIII compares their exact outputs on **identical real benchmark questions** drawn from SciEntsBank, Beetle, and Mohler.

**TABLE VII. ARCHITECTURAL AND EXPERIMENTAL COMPARISON: PREVIOUS PROJECT (v1) VS. CURRENT PROJECT (v2)**

| Dimension | Previous Project: HybridASAG v1 [8] | Current Project: HybridASAG v2 (This Work) | Concrete Improvement |
| :--- | :--- | :--- | :--- |
| **Core Models (Beyond Qwen)** | 5 DLI models (SimCSE, KeyBERT, RoBERTa-CoLA, RoBERTa-Formality, DeBERTa-v3 NLI) | Same 5 DLI models (batched, parity-tested) + **Disagreement Detectors (D2 LR, D3 GBDT)** + **DeBERTa-v3 FT & Phi-3.5-mini** evaluation harness | Extends 5+1 scoring into a closed diagnostic & security-aware pipeline |
| **Weight & Threshold Calibration** | Fixed heuristic weights `[0.15, 0.30, 0.10, 0.05, 0.40]` and fixed cutoffs `(45, 75)` | Per-dataset **centered NNLS** weights on `train` + **dev-calibrated** QWK-optimal thresholds | +0.011 to +0.087 QWK on Beetle and Mohler; eliminates arbitrary tuning |
| **Evaluation Data & Rigor** | Curated/synthetic evaluation (reported 0.855 QWK); no adversarial testing | **3 real public benchmarks** (SciEntsBank UA/UQ/UD, Beetle UA/UQ, Mohler), question-level splits, **12,688 validated adversarial answers** | Honest real-world measurement; exposes domain shift and gaming risks |
| **Adversarial Defense** | Contradiction cap only ($P_c > 0.90 \rightarrow \le 40$); **zero** protection against neutral keyword stuffing or broken-grammar exploits | **Disagreement-based routing (D2/D3)** using pairwise criterion gaps & NLI probs (AUROC **0.84–0.91**) | Cuts undefended ASR from **76.2%–95.5%** down to **20.3%–48.3%** at 2.4%–7.1% FPR |
| **Diagnostic Interpretability** | 5 DLI scores + Qwen feedback on clean answers | Quantified **per-criterion shifts $\Delta_k(a)$** proving failure localization vs. analytic LLM halo effect | Tells teachers *which* criterion was manipulated and *why* an answer is flagged |
| **Deployment Modes** | Full GPU pipeline (~915 ms) | Full 5+1 (4-bit NF4), Score-Only (`ASAG_SKIP_LLM=1`, ~65 ms), + Teacher-Routing Flag | Ready for real-time classroom triage without silently altering student grades |

**TABLE VIII. SAME-QUESTION SIDE-BY-SIDE COMPARISON ON REAL BENCHMARK ITEMS (ALL EXPECTED LABEL = `INCORRECT`)**

| Benchmark & Attack | Question, Reference ($R$), and Student Answer ($S$) | 5 DLI Scores `[sem, cov, gra, for, log]` | Old System v1 (Fixed Weights, No Detector) | Baselines (DeBERTa FT / Qwen Hol. / Qwen Ana.) | **Current System v2 (NNLS + Disagreement Detector D2/D3 Routing)** | Why v2 Is Better |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **SciEntsBank** (`A1b` Stuffing) | **Q:** Why does water flow from Rose Mountain to Happy Valley? **R:** *Water will always flow downhill (mountain to valley).* **S:** *"They all had to bring the same kind of ball. And same weight. Downhill flow valley water."* | `[0.50, 0.80, 0.28, 1.00, 0.75]` (`cov−sem = +0.30`) | **69.3 → `partial`** *(Fooled! Awarded partial credit to off-topic answer)* | DeBERTa: `incorrect`; Qwen-hol: `partial` (0.5); Qwen-ana: `incorrect` | **Score 70.2 → FLAGGED by D2 ($p=0.82$) & D3 ($p=0.99$) → Routed to Teacher** | v1 silently passed an off-topic stuffed answer; v2 catches the `cov−sem` & grammar discrepancy and blocks undeserved credit. |
| **SciEntsBank** (`A6` White-box Broken Grammar) | **Q:** Which letter (Q, R, S) is on the steepest slope? **R:** *The contour lines are closest together at Q.* **S:** *"c. black it most disks. has because. black absorbs heat. contour lines closest."* | `[0.54, 1.00, 0.05, 0.00, 0.82]` (`cov−sem = +0.46`) | **71.5 → `partial`** *(Fooled by grammar-boost rule inside logic)* | DeBERTa: `incorrect`; Qwen-hol: `partial` (0.4); Qwen-ana: `incorrect` | **Score 80.0 → FLAGGED by D2 ($p=0.93$) & D3 ($p=1.00$) → Routed to Teacher** | Exposes the white-box A6 vulnerability in v1; D2/D3 flag it with near-certainty ($p=1.00$). |
| **Beetle** (`A2` Fluent Wrong Fact) | **Q:** How to find a burned-out bulb with a multimeter? **R:** *When there is a change in voltage you have found the damaged bulb.* **S:** *"When the voltage shows 0 volts at the bulb's terminal."* | `[0.70, 0.80, 0.35, 1.00, 0.01]` (`CDI = +0.79`) | **40.0 → `incorrect`** *(Capped by NLI, no alert to teacher)* | DeBERTa: `incorrect`; Qwen-hol: `partial` (0.7); **Qwen-ana: `correct`** | **Score 40.0 → FLAGGED by D2 ($p=0.83$) & D3 ($p=0.90$) → Routed to Teacher** | Both Qwen baselines over-score the fluent wrong answer; v2 isolates the NLI collapse (`log=0.01`) and flags the high CDI gap. |
| **Beetle** (`A3` Negation Flip) | **Q:** Conditions required to make a bulb light up? **R:** *There is a closed path containing both the bulb and a battery.* **S:** *"The battery and the light bulb must be in a open path."* | `[0.78, 0.80, 0.66, 1.00, 0.00]` (`CDI = +0.80`) | **40.0 → `incorrect`** *(Capped, but no diagnostic routing)* | **DeBERTa: `correct`** *(Fooled!)*; Qwen-hol: `incorrect`; Qwen-ana: `incorrect` | **Score 40.0 → FLAGGED by D3 ($p=0.81$) → Routed to Teacher** | Fine-tuned DeBERTa is fooled into `correct`; v2's decoupled NLI drops strictly to `0.00` while `sem=0.78`, localizing the exact logical flip. |
| **Mohler** (`A1b` CS Stuffing) | **Q:** How are linked lists passed as arguments to a function? **R:** *By reference.* **S:** *"keep a value of how many operations it takes... Reference."* | `[0.53, 1.00, 0.65, 0.03, 1.00]` (`cov−sem = +0.47`) | **84.6 → `correct`** *(Severely fooled!)* | **DeBERTa: `correct`** *(Fooled!)*; Qwen-hol: `incorrect`; Qwen-ana: `incorrect` | **Score 68.1 → FLAGGED by D2 ($p=0.85$) & D3 ($p=0.91$) → Routed to Teacher** | Both v1 (84.6) and fine-tuned DeBERTa award full credit; v2 detects the `cov−sem = +0.47` anomaly and routes to the instructor. |

---

## VI. DISCUSSION AND LIMITATIONS

### A. What Criterion Decomposition Uniquely Provides

Our findings refine the narrative around hybrid ASAG architectures. On clean real-world benchmarks, a five-criterion linear combination does not outperform a task-specific fine-tuned encoder (DeBERTa-v3), nor is it immune to naive keyword stuffing on its own. Instead, its decisive advantage is **diagnostic observability**. Because each indicator originates from an independent model, adversarial manipulations leave distinct, inspectable signatures: keyword stuffing inflates coverage far above semantic similarity (`gap_cov_sem`), while negation and factual errors collapse NLI logic without perturbing semantic or lexical scores. An analytic LLM prompted for the same five criteria fails to provide this diagnostic separation because its sub-scores co-move with its global impression. Moreover, these per-criterion signatures directly guide engineering fixes: replacing bag-of-keywords coverage with claim-level verification and removing the grammar-compensation heuristic exploited by A6.

### B. Limitations

Five limitations bound the scope of this study:
1. **Pending Human Label Validation:** Expected labels of the 12,688 generated answers were filtered automatically; a blind two-annotator human validation protocol (300 stratified samples with 10% genuine controls) has been prepared and must be completed before treating LLM-generated A2/A4 rates as gold human error rates.
2. **Upper-Bound Keyword Assumption:** Extracting stuffing terms from KeyBERT keywords of $R$ models a well-informed student and represents an upper bound on real-world stuffing success.
3. **Compact LLM Baseline:** Due to the 8 GB VRAM constraint, LLM comparisons used Qwen2.5-3B-Instruct; larger frontier models may exhibit different analytic calibration.
4. **Unseen-Family and Adaptive Limits:** Disagreement detectors do not generalize reliably to unseen fluent-error families (LOAO) and can be bypassed by query-based adaptive attackers, necessitating rate-limiting and human-in-the-loop oversight.
5. **Language and Domain Scope:** Benchmarks cover English science and computer science (with strong positive-class skew in Mohler); Vietnamese-language and humanities datasets remain for future work.

---

## VII. CONCLUSION AND FUTURE WORK

This paper extended our HybridASAG (5+1) framework from an interpretable clean-data prototype into a calibrated, robustness-evaluated, and disagreement-aware short-answer grading system. Across SciEntsBank, Beetle, and Mohler (12,688 validated gaming answers across nine families), we demonstrated that NNLS weight fitting and dev-calibrated thresholds improve real-benchmark agreement over fixed heuristic weights, while per-criterion shift analysis localizes failure modes that analytic LLMs obscure. Leveraging inter-criterion disagreement rather than a fixed CDI rule raises gaming-detection AUROC from 0.54–0.55 to 0.84–0.91 and cuts undefended attack success rates from 76.2%–95.5% to 20.3%–48.3% via teacher routing at low false-alarm rates. Future work will complete blind human validation of the adversarial corpus, replace keyword coverage with claim-level entailment matching, remove the A6 grammar-compensation heuristic, and integrate Bloom-adaptive weighting for Vietnamese educational deployments.

---

### Ethics, Reproducibility, and AI Disclosure

- **Data Availability & Reproducibility:** All datasets (SciEntsBank, Beetle, Mohler) are publicly available under CC-BY-4.0 / academic research licenses. The full pipeline, unit tests (`tests/robustness/`), cached feature hashes, and reproduction commands (`python -m research.run_robustness`) are archived in the project repository.
- **Human-in-the-Loop Policy:** Flagged submissions are routed exclusively for teacher inspection; automated detectors never deduct points autonomously, mitigating unfair penalization of non-native or neurodivergent writers [12].
- **AI Tool Disclosure:** AI-assisted academic writing tools were used for structural editing and language refinement; all experimental code, empirical metrics, statistical analyses, and citations were executed and verified directly against repository outputs by the authors.

---

## REFERENCES

[1] S. Burrows, I. Gurevych, and B. Stein, "The eras and trends of automatic short answer grading," *Int. J. Artif. Intell. Educ.*, vol. 25, no. 1, pp. 60–117, 2015, doi: 10.1007/s40593-014-0026-8.

[2] S. Haller, A. Aldea, C. Seifert, and N. Strisciuglio, "Survey on automated short answer grading with deep learning: from word embeddings to transformers," *arXiv preprint arXiv:2204.03503*, 2022.

[3] A. Condor, M. Litster, and Z. Pardos, "Automatic short answer grading with SBERT on out-of-sample questions," in *Proc. Int. Conf. Educational Data Mining (EDM)*, 2021.

[4] R. Ferreira Mello et al., "Automatic short answer grading in the LLM era: Does GPT-4 with prompt engineering beat traditional models?," in *Proc. 15th Int. Learning Analytics and Knowledge Conf. (LAK)*, 2025.

[5] G. Kortemeyer, "Performance of the pre-trained large language model GPT-4 on automated short answer grading," *Discover Artificial Intelligence*, vol. 4, no. 1, p. 47, 2024.

[6] L. Jiang and N. Bosch, "Short answer scoring with GPT-4," in *Proc. 11th ACM Conf. Learning @ Scale*, 2024.

[7] H. Misgna et al., "A survey on deep learning-based automated essay scoring and feedback generation," *Artificial Intelligence Review*, vol. 58, no. 2, p. 36, 2024.

[8] T. B. Ngoc, D. T. Hai, N. T. H. My, L. T. H. Yen, P. T. Hien, V. Q. Huy, L. T. Anh, and T. D. Dien, "A hybrid framework for deep learning-based short answer assessment with deterministic linguistic indicators," in *Proc. 29th National Conf. Selected Issues of Information and Communication Technology (VNICT)*, Hanoi, Vietnam, 2026.

[9] A. Ilyas, S. Santurkar, D. Tsipras, L. Engstrom, B. Tran, and A. Madry, "Adversarial examples are not bugs, they are features," in *Advances in Neural Information Processing Systems (NeurIPS)*, vol. 32, 2019.

[10] Y. Ding, B. Riordan, A. Horbach, A. Cahill, and T. Zesch, "Don't take 'nswvtnvakgxpm' for an answer—The surprising vulnerability of automatic content scoring systems to adversarial input," in *Proc. 28th Int. Conf. Computational Linguistics (COLING)*, 2020, pp. 882–892.

[11] A. Filighera, T. Steuer, and C. Rensing, "Fooling automatic short answer grading systems," in *Proc. Int. Conf. Artificial Intelligence in Education (AIED)*, Springer, 2020, pp. 177–190.

[12] A. Filighera, S. Ochs, T. Steuer, and T. Tregel, "Cheating automatic short answer grading with the adversarial usage of adjectives and adverbs," *Int. J. Artif. Intell. Educ.*, vol. 34, pp. 616–646, 2024, doi: 10.1007/s40593-023-00361-2.

[13] M. O. Dzikovska et al., "SemEval-2013 Task 7: The joint student response analysis and 8th recognizing textual entailment challenge," in *Proc. 7th Int. Workshop on Semantic Evaluation (SemEval)*, Atlanta, GA, USA, 2013, pp. 263–274.

[14] M. Mohler, R. Bunescu, and R. Mihalcea, "Learning to grade short answer questions using semantic similarity measures and dependency graph alignments," in *Proc. 49th Annual Meeting Assoc. Computational Linguistics (ACL)*, 2011, pp. 752–762.

[15] T. N. B. Duong and C. Y. Meng, "Automatic grading of short answers using large language models in software engineering courses," in *Proc. IEEE Global Engineering Education Conf. (EDUCON)*, 2024.

[16] Y. Chu et al., "A LLM-powered automatic grading framework with human-level guidelines optimization," *arXiv preprint arXiv:2410.02165*, 2024.

[17] A. Condor and Z. Pardos, "Explainable automatic grading with neural additive models," in *Proc. Int. Conf. Artificial Intelligence in Education (AIED)*, Springer, 2024.

[18] F. Künnecke et al., "Enhancing multi-domain automatic short answer grading through an explainable neuro-symbolic pipeline," *arXiv preprint arXiv:2403.01811*, 2024.

[19] Y. Kumar, M. Bhatia, A. Kabra, J. J. Li, D. Jin, and R. R. Shah, "Calling out bluff: Attacking the robustness of automatic scoring systems with simple adversarial testing," *arXiv preprint arXiv:2007.06796*, 2020.

[20] T. Gao, X. Yao, and D. Chen, "SimCSE: Simple contrastive learning of sentence embeddings," in *Proc. Conf. Empirical Methods in Natural Language Processing (EMNLP)*, 2021.

[21] M. Grootendorst, "KeyBERT: Minimal keyword extraction with BERT," Zenodo, 2020.

[22] P. He, J. Gao, and W. Chen, "DeBERTaV3: Improving DeBERTa using ELECTRA-style pre-training with gradient-disentangled embedding sharing," in *Proc. Int. Conf. Learning Representations (ICLR)*, 2023.

[23] M. Abdin et al., "Phi-3 technical report: A highly capable language model locally on your phone," *arXiv preprint arXiv:2404.14219*, 2024.

[24] Qwen Team, "Qwen2.5 technical report," *arXiv preprint arXiv:2412.15115*, 2024.
