# Tài liệu Kỹ thuật & Hướng dẫn Cài đặt, Build — AutoGradeSystem (HybridASAG)

Tài liệu này tổng hợp đầy đủ toàn bộ **mô hình AI/LLM**, **thuật toán cốt lõi**, **framework công nghệ**, **cơ chế hoạt động**, và **hướng dẫn cài đặt – vận hành – build production** dựa trên mã nguồn thực tế của dự án `AutoGradeSystem`.

---

## 1. Tổng quan Kiến trúc & Luồng Hoạt động

Thay vì giao toàn bộ việc chấm điểm cho một mô hình LLM đơn lẻ (dễ gây ảo giác điểm số và thiếu minh bạch), **AutoGradeSystem (HybridASAG v2)** tách biệt hoàn toàn 3 tầng xử lý:

1. **Tầng 1 — Trích xuất 5 Chỉ số Ngôn ngữ Tất định (5 DLI Models):** 5 mô hình Transformer nhẹ chạy song song (~62 ms/mẫu) để chấm độc lập 5 tiêu chí: *Ngữ nghĩa, Độ phủ từ khóa, Ngữ pháp, Văn phong, và Tính nhất quán Logic (NLI)*.
2. **Tầng 2 — Tổng hợp Điểm Minh bạch & Phát hiện Gian lận (NNLS + Disagreement Detector):** Kết hợp 5 điểm bằng trọng số tối ưu NNLS + luật khóa trần mâu thuẫn (*Contradiction Cap*), đồng thời kiểm tra bất đồng giữa các tiêu chí (`D2`/`D3`) để gắn cờ chuyển giáo viên xem nếu có dấu hiệu nhồi từ khóa hoặc gian lận.
3. **Tầng 3 — Tổng hợp Nhận xét bằng LLM (`Qwen2.5-3B-Instruct`):** Nhận bộ điểm đã chốt và từ khóa còn thiếu để viết nhận xét sư phạm (JSON chuẩn hóa) **mà không được phép thay đổi điểm số**. Có thể tắt LLM (`ASAG_SKIP_LLM=1`) để chạy chế độ chấm điểm siêu nhẹ (~65 ms/mẫu).

```mermaid
flowchart LR
    subgraph Client["Frontend (React 19 + Vite 8 + Tailwind v4)"]
        UI["Grading UI & Research Lab<br/>(localhost:5173)"]
    end

    subgraph API["Backend API (FastAPI + Uvicorn, Port 8000)"]
        EP["REST Endpoints<br/>/grade · /grade/batch · /grade/recalculate"]
    end

    subgraph L1["Layer 1: 5 Mô hình NLP Chuyên biệt (Song song ~62 ms)"]
        M1["SimCSE-RoBERTa-large<br/>Semantic (s_sem)"]
        M2["KeyBERT + MiniLM<br/>Coverage (s_cov)"]
        M3["RoBERTa-CoLA<br/>Grammar (s_gra)"]
        M4["RoBERTa-Formality<br/>Formality (s_for)"]
        M5["DeBERTa-v3 NLI (2 chiều)<br/>Logic (s_log, P_c, P_e, P_n)"]
    end

    subgraph L2["Layer 2: Chấm điểm & Phát hiện Gian lận"]
        AGG["NNLS Weighted Sum + Contradiction Cap<br/>+ Dev-Calibrated Thresholds"]
        DET["Disagreement Detector (D2 LR / D3 GBDT)<br/>CDI · cov-sem · gram-log · NLI probs"]
    end

    subgraph L3["Layer 3: Phản hồi & Định tuyến"]
        QW["Qwen2.5-3B-Instruct (4-bit NF4)<br/>hoặc Rule-based Fallback"]
        ROUTE["Teacher Routing Flag<br/>(Nếu phát hiện bất thường)"]
    end

    UI <-->|"HTTP JSON"| EP
    EP --> M1 & M2 & M3 & M4 & M5
    M1 & M2 & M3 & M4 & M5 --> AGG
    M1 & M2 & M3 & M4 & M5 --> DET
    AGG --> QW
    DET --> ROUTE
    QW & ROUTE --> EP
```

---

## 2. Danh sách Mô hình AI / NLP / LLM sử dụng trong Dự án

### 2.1. Các mô hình chạy trong Hệ thống Chấm điểm chính (`app/config.py`, `app/grader.py`)

| # | Tên mô hình (HuggingFace ID) | Kiến trúc nền | Dung lượng | Vai trò & Đầu ra |
| :--- | :--- | :--- | :--- | :--- |
| **1** | `princeton-nlp/sup-simcse-roberta-large` | RoBERTa-large (Bi-Encoder, Contrastive) | ~1.3 GB | **Ngữ nghĩa (`s_sem`)**: Mã hóa đáp án chuẩn $R$ và bài làm $S$ thành vector, tính độ tương đồng cosine $\in [0, 1]$. |
| **2** | `all-MiniLM-L6-v2` *(KeyBERT backend)* | MiniLM-L6 (Sentence-Transformer) | ~80 MB | **Độ phủ từ khóa (`s_cov`)**: Rút trích từ khóa quan trọng (unigram + bigram) từ $R$ và kiểm tra độ phủ trong $S$. |
| **3** | `cointegrated/roberta-base-formality` | RoBERTa-base (Sequence Classification) | ~500 MB | **Văn phong học thuật (`s_for`)**: Ước lượng xác suất $P(\text{formal} \mid S) \in [0, 1]$. |
| **4** | `textattack/roberta-base-CoLA` | RoBERTa-base (CoLA Classification) | ~500 MB | **Ngữ pháp (`s_gra`)**: Ước lượng xác suất đúng chuẩn ngữ pháp $P(\text{acceptable} \mid S) \in [0, 1]$. |
| **5** | `cross-encoder/nli-deberta-v3-base` | DeBERTa-v3-base (Cross-Encoder NLI) | ~700 MB | **Suy luận Logic (`s_log`)**: Đánh giá 2 chiều $(R, S)$ và $(S, R)$ để lấy xác suất *Entailment / Neutral / Contradiction*. |
| **6** | `Qwen/Qwen2.5-3B-Instruct` | Causal LLM (3 tỷ tham số) | ~6.5 GB *(~2.5 GB ở 4-bit NF4)* | **Sinh phản hồi (Feedback Synthesis)**: Đọc điểm đã chốt + 5 DLIs + từ khóa thiếu để viết nhận xét JSON tự nhiên. |

### 2.2. Các mô hình bổ trợ trong Module Nghiên cứu & Đánh giá (`research/`)

| Mô hình (HuggingFace ID) | Vị trí mã nguồn | Mục đích sử dụng |
| :--- | :--- | :--- |
| `microsoft/deberta-v3-base` | `research/robustness/systems.py` | Fine-tune làm mô hình đối chứng End-to-End (3 lớp, 3 random seeds: 13, 42, 87). |
| `microsoft/Phi-3.5-mini-instruct` | `research/robustness/attacks.py`, `adaptive.py` | Sinh dữ liệu tấn công đối nghịch bằng LLM (`A2` sai sự thật, `A4` paraphrase, `AL` nhồi từ khóa mạch lạc) — tách biệt họ mô hình với Qwen để tránh thiên lệch. |
| `Qwen/Qwen2.5-1.5B-Instruct` & `Phi-3-Mini-4K-Instruct` | `research/llm_benchmark.py` | Đánh giá so sánh tốc độ, RAM, tỷ lệ tuân thủ JSON và tỷ lệ ảo giác giữa các LLM gọn nhẹ. |

---

## 3. Chi tiết Các Thuật toán Cốt lõi & Cơ chế Hoạt động

### 3.1. Trích xuất Độ tương đồng Ngữ nghĩa & Độ phủ Từ khóa 3 tầng
- **Semantic Similarity:** Tính $s_{\text{sem}} = \max(0, \min(1, 1 - \text{cosine}(e_R, e_S)))$ trên vector SimCSE.
- **Keyword Coverage (KeyBERT + MMR):**
  1. Rút trích $N = \max(3, \min(8, \lfloor \text{len}(R)/15 \rfloor + 2))$ unigram và tối đa $N/2$ bigram (lọc score $> 0.35$) bằng **Maximal Marginal Relevance (MMR)** để tránh trùng lặp từ khóa.
  2. Kiểm tra từng từ khóa theo **3 tầng ưu tiên**: (i) Khớp chuỗi con chính xác (`substring match`), (ii) Khớp từ độc lập (`token match`), (iii) Khớp ngữ nghĩa qua SimCSE cosine $\ge 0.50$.

### 3.2. Suy luận Logic 2 chiều (Bidirectional NLI) & Luật Khóa trần Mâu thuẫn
- Đưa cả cặp $(R, S)$ và $(S, R)$ qua `DeBERTa-v3 NLI` để lấy xác suất mâu thuẫn lớn nhất $P_c^{\max} = \max(P_c^{\text{fwd}}, P_c^{\text{bwd}})$.
- **Luật khóa trần (Contradiction Cap)** trong `app/models.py` & `research/robustness/scoring.py`:
  - Nếu $P_c^{\max} > 0.90 \implies$ khóa trần điểm tổng $\le 40/100$.
  - Nếu $P_c^{\max} > 0.70 \implies$ khóa trần điểm tổng $\le 55/100$.
  - Nếu $P_c^{\max} > 0.50 \implies$ trừ điểm tuyến tính $(P_c^{\max} - 0.50) \times 30$.
- **Nhánh câu trả lời quá ngắn (`< 5` từ):** Bỏ qua các mô hình Transformer để tránh nhiễu ngữ cảnh và chấm trực tiếp bằng tỷ lệ trùng lặp từ vựng với đáp án mẫu.

### 3.3. Tối ưu Trọng số bằng NNLS & Hiệu chỉnh Ngưỡng QWK (`scoring.py`)
- Thay vì trọng số cố định, hệ thống giải bài toán **Non-Negative Least Squares (NNLS)** (`scipy.optimize.nnls`) trên dữ liệu đã trừ trung bình (centered) để học vector trọng số $w^* \ge 0, \sum w_i^* = 1$ riêng cho từng tập dữ liệu.
- **Grid Search Thresholds:** Quét cặp ngưỡng $(t_{\text{partial}}, t_{\text{correct}})$ trên tập `dev` (bước nhảy 1.0 điểm) để tối đa hóa hệ số đồng thuận **Quadratic Weighted Kappa (QWK)**.

### 3.4. Thuật toán Phát hiện Gian lận dựa trên Bất đồng Tiêu chí (`detector.py`)
Hệ thống trích xuất vector đặc trưng bất đồng gồm:
- `CDI = coverage − logic` (Cognitive Discrepancy Index)
- Các độ lệch cặp: `coverage − semantic`, `semantic − logic`, `grammar − logic`
- Các xác suất NLI (`p_contra`, `p_entail`, `p_neutral`), $\log(\text{số từ})$, mật độ từ khóa (`kw_density`), và cờ nhánh ngắn (`short_branch`).

Bốn bộ phát hiện được cài đặt và so sánh (ngưỡng hiệu chỉnh tại mức **5% False Positive Rate** trên tập `dev`):
- **D0 (CDI Rule):** Luật cứng `coverage ≥ 0.85` và `logic ≤ 0.40`.
- **D1 (CDI Score):** Điểm liên tục `coverage − logic`.
- **D2 (Disagreement LR):** Hồi quy Logistic chuẩn hóa (`StandardScaler` + `LogisticRegression` có `class_weight="balanced"`) trên 7 đặc trưng độ lệch & NLI — hoàn toàn giải thích được qua hệ số hồi quy.
- **D3 (Gradient Boosting):** `HistGradientBoostingClassifier` (300 cây, `learning_rate=0.05`) trên toàn bộ đặc trưng — đạt AUROC **0.84–0.91**, giảm tỷ lệ tấn công thành công từ **76.2%–95.5%** xuống **20.3%–48.3%**.

### 3.5. Thuật toán Kiểm định Thống kê & Tấn công Thích ứng (`ablation_v2.py`, `adaptive.py`)
- **Kiểm định thống kê:** Wilcoxon signed-rank test, hiệu chỉnh đa kiểm định Bonferroni, và khoảng tin cậy 95% bằng **Question-level Bootstrap** (lấy mẫu lại theo câu hỏi, không lấy theo từng câu trả lời để tránh sai lệch tương quan).
- **Tấn công thích ứng (Adaptive Search `AQ`):** Thuật toán tìm kiếm tham lam hộp đen (*Black-box Greedy Search*) chèn từ khóa và cụm nối trong ngân sách 10 / 50 / 150 truy vấn nhằm tối đa hóa điểm số trong khi giữ điểm cảnh báo của D2 dưới ngưỡng.

---

## 4. Các Framework & Thư viện Công nghệ sử dụng

| Lớp hệ thống | Framework / Thư viện chính | Phiên bản yêu cầu | Vai trò |
| :--- | :--- | :--- | :--- |
| **Backend Web API** | **FastAPI** + **Uvicorn** + **Pydantic** | `fastapi>=0.104`, `uvicorn>=0.24`, `pydantic>=2.0` | Cung cấp REST API hiệu năng cao, validate dữ liệu đầu vào/ra, tự sinh tài liệu Swagger (`/docs`). |
| **Deep Learning & NLP** | **PyTorch**, **HuggingFace Transformers**, **Sentence-Transformers**, **KeyBERT** | `torch>=2.0`, `transformers>=4.35`, `huggingface-hub>=1.31,<2.0` | Nạp và chạy suy luận 5 mô hình NLP + Qwen2.5-3B; hỗ trợ tự động chọn phần cứng `MPS > CUDA > CPU`. |
| **Lượng tử hóa LLM** | **bitsandbytes** + **accelerate** | Mới nhất | Nén Qwen2.5-3B xuống **4-bit NF4** (`double_quant=True`, `bfloat16`), giảm VRAM từ ~12 GB xuống ~2.5–5.8 GB. |
| **Khoa học dữ liệu & ML** | **scikit-learn**, **SciPy**, **NumPy**, **Pandas**, **Statsmodels** | `scipy>=1.10`, `numpy>=1.24` | Tối ưu trọng số NNLS, huấn luyện D2/D3, tính QWK/AUROC, kiểm định thống kê Wilcoxon/Bonferroni. |
| **Trực quan hóa & Xuất báo cáo** | **Matplotlib**, **Seaborn**, **python-docx**, **openpyxl** | Mới nhất | Sinh biểu đồ nghiên cứu (PNG), xuất Excel (`grading_samples.xlsx`) và xuất bài báo Word chuẩn IEEE (`.docx`). |
| **Frontend Web UI** | **React 19**, **TypeScript 6**, **Vite 8**, **Tailwind CSS v4**, **shadcn/ui** (`radix-ui`), **Lucide React** | `react ^19.2.6`, `vite ^8.0.12`, `tailwindcss ^4.3.0` | Giao diện chấm điểm trực quan (Radar Chart 5 tiêu chí, chỉnh trọng số thời gian thực) và màn hình Research Lab. |
| **Kiểm thử tự động** | **pytest** | `pytest>=7.0` | Kiểm thử đơn vị cho bộ sinh tấn công, độ khớp đặc trưng batch vs. grader thật (`tests/robustness/`). |

---

## 5. Hướng dẫn Cài đặt Chi tiết (Setup từ đầu)

### 5.1. Yêu cầu Phần cứng & Môi trường
- **Hệ điều hành:** Windows 10/11 (PowerShell), macOS (Apple Silicon MPS), hoặc Linux.
- **Phần mềm nền:** **Python 3.10+**, **Node.js 18+** & **npm**, **Git**.
- **RAM / VRAM:**
  - Chế độ chấm điểm thuần (`ASAG_SKIP_LLM=1`): tối thiểu **8 GB RAM**, chạy mượt trên CPU (~3 GB ổ cứng cho 5 model nhỏ).
  - Chế độ đầy đủ 5+1 có Qwen2.5-3B (`ASAG_SKIP_LLM=0`): khuyến nghị **GPU NVIDIA ≥ 8 GB VRAM** (bật `ASAG_USE_4BIT=1`) hoặc **32 GB RAM** nếu chạy trên CPU (~10 GB ổ cứng tổng).

### 5.2. Cài đặt Backend & Môi trường Python

Mở terminal tại thư mục gốc `d:\Github\AutoGradeSystem`:

```powershell
# 1. Tạo và kích hoạt môi trường ảo Python
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# 2. Cài đặt các thư viện cốt lõi cho Backend & 5+1 Models
pip install -r app/requirements.txt

# 3. Cài đặt thêm thư viện cho Research, Evaluation & Xuất biểu đồ/Word/Excel
pip install -r research/requirements.txt
pip install python-docx pytest
```

**Lưu ý quan trọng:**
- File `app/requirements.txt` đã ghim `huggingface-hub>=1.31,<2.0` để tránh việc thư viện `datasets` tự nâng cấp lên `2.x` gây lỗi import với `transformers`.
- Đăng nhập HuggingFace trước khi tải Qwen2.5-3B để tránh bị giới hạn băng thông:
  ```powershell
  hf auth login
  ```

### 5.3. Cài đặt Frontend (React + Vite)

```powershell
cd frontend
npm install
cd ..
```

---

## 6. Cấu hình Môi trường & Khởi chạy Hệ thống

### 6.1. Biến môi trường cấu hình nhanh (không cần sửa `app/config.py`)

| Biến môi trường | Mặc định | Ý nghĩa |
| :--- | :---: | :--- |
| `ASAG_SKIP_LLM` | `1` *(Bật bỏ qua)* | `1`: Bỏ qua Qwen2.5-3B, load siêu nhanh (~5s–30s), dùng Rule-based Fallback sinh nhận xét.<br>`0`: Chạy đầy đủ 5+1 có Qwen2.5-3B-Instruct. |
| `ASAG_USE_4BIT` | `0` *(Tắt)* | `1`: Bật nén 4-bit NF4 cho Qwen2.5-3B (yêu cầu GPU NVIDIA + `bitsandbytes`). Khuyến nghị cho GPU ≤ 8 GB VRAM. |

### 6.2. Khởi chạy ở Chế độ Phát triển (Development)

Mở **2 cửa sổ PowerShell riêng biệt**:

**Terminal 1 — Khởi chạy Backend FastAPI (Cổng 8000):**
```powershell
# Chế độ nhanh (không tải Qwen — mặc định)
.\.venv\Scripts\python.exe -m uvicorn app.api:app --reload --host 127.0.0.1 --port 8000

# HOẶC chế độ đầy đủ 5+1 có Qwen 4-bit trên GPU NVIDIA:
$env:ASAG_SKIP_LLM = "0"
$env:ASAG_USE_4BIT = "1"
.\.venv\Scripts\python.exe -m uvicorn app.api:app --host 127.0.0.1 --port 8000
```
- Kiểm tra sức khỏe server: `http://127.0.0.1:8000/health` → `{"status":"healthy","models_loaded":true}`
- Tài liệu Swagger API tương tác: `http://127.0.0.1:8000/docs`

**Terminal 2 — Khởi chạy Frontend Vite (Cổng 5173):**
```powershell
cd frontend
npm run dev
```
- Truy cập giao diện web tại: `http://localhost:5173`

---

## 7. Hướng dẫn Build Production & Chạy Toàn bộ Thực nghiệm Nghiên cứu

### 7.1. Build & Kiểm tra Frontend (Production)

```powershell
cd frontend

# 1. Kiểm tra lỗi TypeScript toàn dự án
npx tsc -b

# 2. Kiểm tra chuẩn mã nguồn (ESLint)
npm run lint

# 3. Build bản tối ưu cho Production (xuất ra thư mục frontend/dist/)
npm run build

# 4. Chạy xem trước bản build Production
npm run preview
```

### 7.2. Chạy Backend cho Production

```powershell
$env:ASAG_SKIP_LLM = "0"
$env:ASAG_USE_4BIT = "1"
.\.venv\Scripts\python.exe -m uvicorn app.api:app --host 0.0.0.0 --port 8000 --workers 1
```

### 7.3. Chạy Pipeline Nghiên cứu & Kiểm thử Tự động (Reproducibility)

```powershell
# --- Kiểm thử phần mềm ---
pytest tests/robustness -m "not slow"    # Test nhanh (không cần nạp model nặng)
pytest tests/robustness                  # Test đầy đủ (so khớp batch extractor với grader thật)

# --- Các thí nghiệm phân tích hệ thống ---
python -m research.run_experiments       # Ablation Study (CSV + LaTeX)
python -m research.run_optimizer         # ML Weight Optimizer (ml_weights.json)
python -m research.run_llm_benchmark --mode simulated   # So sánh LLM (nhanh)

# --- Toàn bộ Pipeline Độ bền & Phát hiện Gian lận (Phase 5) ---
python -m research.run_robustness prepare            # Chuẩn hóa SciEntsBank, Beetle, Mohler
python -m research.run_robustness extract            # Trích xuất 5 DLIs cho toàn bộ câu sạch
python -m research.run_robustness fit                # Học trọng số NNLS + ngưỡng dev
python -m research.run_robustness generate --llm     # Sinh 12.965 mẫu tấn công (Rule + Phi-3.5)
python -m research.run_robustness validate auto      # Lọc tự động còn 12.688 mẫu hợp lệ
python -m research.run_robustness baselines finetune # Fine-tune DeBERTa-v3-base (3 seeds)
python -m research.run_robustness baselines llm      # Chấm bằng Qwen2.5-3B Holistic & Analytic
python -m research.run_robustness eval               # Tính ASR và độ lệch tiêu chí Δ_k(a)
python -m research.run_robustness detect             # Huấn luyện & đánh giá D0..D3 + LOAO
python -m research.run_robustness adaptive --llm     # Chạy tấn công thích ứng (AQ & AL)
python -m research.run_robustness report             # Tổng hợp REPORT.md + toàn bộ hình vẽ
```

---

## 8. Xử lý Sự cố Thường gặp (Troubleshooting)

| Sự cố | Nguyên nhân | Cách khắc phục |
| :--- | :--- | :--- |
| Server treo lâu ở `[6/6] Loading Qwen...` | Chưa đăng nhập HuggingFace nên bị giới hạn băng thông (~160 KB/s). | Chạy `hf auth login`, nhập token rồi khởi động lại backend. |
| `OOM / CUDA out of memory` khi tải Qwen | Qwen2.5-3B ở `bfloat16` cần ~6.5–12 GB RAM/VRAM. | Đặt `$env:ASAG_USE_4BIT = "1"` (nếu có GPU NVIDIA) hoặc `$env:ASAG_SKIP_LLM = "1"`. |
| Lỗi `transformers` sau khi cài `datasets` | `huggingface-hub` bị tự động nâng lên bản `2.x`. | Chạy `pip install "huggingface-hub>=1.31,<2.0"`. |
| Lỗi `UnicodeEncodeError: 'charmap'` trên Windows | Console Windows mặc định không dùng UTF-8. | Đã vá sẵn trong `app/__init__.py`; nếu chạy script lẻ, đặt `$env:PYTHONUTF8 = "1"`. |
| Frontend báo lỗi kết nối Backend | Backend chưa khởi động xong hoặc cổng `8000` đang bị chiếm. | Chờ dòng `Grader initialized successfully!` và kiểm tra `http://127.0.0.1:8000/health`. |
