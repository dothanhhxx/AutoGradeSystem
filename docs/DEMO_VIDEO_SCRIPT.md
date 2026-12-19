# Kịch Bản Quay & Dựng Video Demo — AutoGradeSystem (v1 vs v2)

> **Thời lượng mục tiêu:** 6–8 phút (khuyến nghị dựng hoàn chỉnh ~7 phút 30 giây)  
> **Cấu trúc 2 phần:**
> 1. **Phần UI (v1):** Demo giao diện web hiện tại để thấy cách chấm đa tiêu chí và **điểm yếu khiến v1 bị lừa**.
> 2. **Phần Terminal & Kết quả (v2):** Chạy lại pipeline nghiên cứu từ cache để thấy **v2 phát hiện gian lận (`FLAGGED`)** và **tái lập 100% kết quả**.

> [!IMPORTANT]
> **Điểm cần nắm trước khi quay:**
> - Web app (`app/` + `frontend/`) hiện tại vẫn là **grader v1**: dùng trọng số preset cố định (mặc định `balanced` 20% mỗi tiêu chí), `prompt_version = "v1"`, chưa tích hợp trọng số NNLS, cap điểm mâu thuẫn hay bộ phát hiện `D2/D3`.
> - Bộ phát hiện `D2/D3` và cờ `FLAGGED → chuyển giáo viên` nằm trong pipeline nghiên cứu `research/robustness/` và được train lại từ cache (`experiments/cache/robustness/features.jsonl`) mỗi khi chạy lệnh `detect`. Vì vậy **cờ `FLAGGED` của v2 được demo ở Terminal và bảng kết quả**, không có trên Web UI.

---

## 1. Checklist Chuẩn Bị Trước Khi Quay (Pre-production)

Hoàn thành toàn bộ danh sách dưới đây trước khi bấm quay màn hình để tránh chờ load model hay lỗi cấu hình:

- [ ] **Mở sẵn 3 cửa sổ PowerShell** tại thư mục `d:\Github\AutoGradeSystem`:
  - **Terminal 1 — Backend v1 (FastAPI):**
    ```powershell
    .\.venv\Scripts\Activate.ps1
    python -m uvicorn app.api:app --host 127.0.0.1 --port 8000
    ```
    *(Đợi đến khi thấy `Application startup complete.`)*
  - **Terminal 2 — Frontend (Vite/React):**
    ```powershell
    cd frontend; npm run dev
    ```
  - **Terminal 3 — Unit Test / API / Pipeline v2:**
    ```powershell
    .\.venv\Scripts\Activate.ps1
    pytest -m "not slow" -v
    ```
    *(Xác nhận `24 passed, 2 deselected`, sau đó gõ `cls` cho sạch màn hình trước khi quay.)*
- [ ] **Mở sẵn 3 tab trình duyệt:**
  1. `http://127.0.0.1:8000/health`
  2. `http://127.0.0.1:8000/docs`
  3. `http://localhost:5173` → **Bấm chuyển chế độ sang `Live`** (thanh trên cùng bên phải; tuyệt đối **không** để `Simulated`), sau đó chọn sẵn tab **Single** (Single Grading).
- [ ] **Mở sẵn các file ảnh/biểu đồ** (trong trình xem ảnh hoặc tab riêng để Alt+Tab mượt):
  - `docs/v2_diagrams/fig1_system_architecture_vertical.png`
  - `docs/v2_diagrams/fig4_results_dashboard.png`
  - `experiments/results/robustness/figures/fig_asr.png`
  - `experiments/results/robustness/figures/fig_roc.png`
  - `experiments/results/robustness/figures/fig_criterion_shift.png`
- [ ] **Warm-up model:** Chấm thử 1 câu bất kỳ trên UI ở chế độ `Live` trước khi quay để model tải sẵn vào RAM/VRAM, tránh khựng lâu lúc quay.
- [ ] **Kiểm tra trạng thái repo sạch:** Chạy `git diff --stat experiments/results` đảm bảo không có thay đổi dở dang.

---

## 2. Timeline Storyboard (Dành Cho Người Edit Video)

| STT | Cảnh | Timeline | Màn hình (Visual) | Text Overlay / Graphic khi edit | Mục tiêu cảnh |
| :-: | :--- | :---: | :--- | :--- | :--- |
| 1 | Kiến trúc hệ thống | `0:00 – 0:30` | Ảnh `fig1_system_architecture_vertical.png` | Nhãn `Phase 2: NNLS + Cap` & `Phase 3: D2/D3 → FLAGGED` | Giới thiệu tổng quan kiến trúc & khác biệt v1 vs v2 |
| 2 | Khởi động & Health | `0:30 – 1:00` | Terminal 1–2, `/health`, `/docs`, UI `Live` | Badge `LIVE API MODE (v1)` ở góc màn hình | Chứng minh hệ thống thật đang chạy cục bộ |
| 3 | Demo UI (v1) — 3 Test | `1:00 – 3:00` | Tab `Single` + biểu đồ radar 5 tiêu chí | Callout so sánh `v1 vs v2 (FLAGGED)` tại Test 1 & Test 2 | Cho thấy radar tách lỗi Logic nhưng v1 vẫn bị lừa nhồi từ khóa |
| 4 | Đổi Preset & Gọi API | `3:00 – 3:45` | Đổi Weight Preset trên UI + PowerShell `Invoke-RestMethod` | Ghi chú `v1: tay (20%) vs v2: NNLS (logic 0.42)` | Cho thấy sự phụ thuộc vào trọng số chọn tay của v1 & API JSON |
| 5 | Pipeline v2 từ Cache | `3:45 – 5:45` | Terminal 3 chạy `fit`, `eval`, `detect`, `report`, `git diff` | Tua nhanh `2x–4x` lúc chạy; freeze & zoom bảng `detect` | Chứng minh v2 giảm ASR mạnh và tái lập 100% bằng CPU |
| 6 | Bảng kết quả & Hình | `5:45 – 6:45` | `fig4_results_dashboard.png` & thư mục `figures/` | Highlight `ASR: 76%→20%`, `AUROC: 0.84–0.91`, `A3: -1.30 SD` | Tổng hợp định lượng hiệu quả chống gian lận trên 3 benchmark |
| 7 | Hạn chế & Kết luận | `6:45 – 7:30` | Slide/bảng tóm tắt 3 hạn chế + số QWK & Adaptive | Bảng `Hạn chế & Hướng phát triển` | Tăng tính trung thực học thuật & định hướng v3 |

---

## 3. Kịch Bản Chi Tiết Từng Cảnh

### Cảnh 1: Kiến Trúc Hệ Thống (`0:00 – 0:30`)
- **Thao tác màn hình (Visual):**
  - Hiển thị toàn màn hình ảnh `docs/v2_diagrams/fig1_system_architecture_vertical.png`.
  - Di chuyển con trỏ chuột lần lượt từ **Phase 1** (trích xuất 5 tiêu chí) xuống **Phase 2** và **Phase 3**.
- **Lời thoại gợi ý (Voiceover):**
  > "Xin chào mọi người, đây là demo hệ thống chấm điểm câu trả lời ngắn tự động AutoGradeSystem. Hệ thống gồm 3 pha: Pha 1 trích xuất 5 tiêu chí độc lập gồm Semantic, Coverage, Formality, Grammar và Logic. Ở bản nâng cấp v2, Pha 2 được cải tiến bằng trọng số học từ dữ liệu NNLS kết hợp quy tắc chặn trần điểm khi có mâu thuẫn; đồng thời bổ sung mới Pha 3 với bộ phát hiện gian lận D2/D3 và cờ `FLAGGED` để chuyển giáo viên kiểm tra. Do giao diện web hiện tại vẫn chạy bản v1, video sẽ chia 2 phần: phần đầu chạy UI v1 để thấy điểm mạnh giải thích theo tiêu chí và điểm yếu dễ bị lừa; phần sau chạy pipeline v2 trên terminal để chứng minh khả năng phát hiện các ca gian lận đó."
- **Ghi chú Edit Video:**
  - Dùng hiệu ứng **zoom nhẹ + khoanh khung đỏ/vàng** quanh khối Phase 2 (ghi text: `Nâng cấp: NNLS + Cap mâu thuẫn`) và Phase 3 (`Mới: Detector D2/D3 + FLAGGED`).

---

### Cảnh 2: Khởi Động & Kiểm Tra Hệ Thống (`0:30 – 1:00`)
- **Thao tác màn hình (Visual):**
  1. Chuyển nhanh qua **Terminal 1** (thấy `uvicorn` đang chạy cổng `8000`) và **Terminal 2** (thấy Vite chạy cổng `5173`).
  2. Trên trình duyệt, mở tab `http://127.0.0.1:8000/health` (chờ thấy JSON trạng thái khỏe).
  3. Chuyển sang tab `http://127.0.0.1:8000/docs` (cuộn nhanh qua các endpoint `/grade`, `/grade/recalculate`).
  4. Chuyển sang tab `http://localhost:5173`, chỉ rõ nút **`Live`** đang bật (không phải `Simulated`), rồi bấm vào tab **`Single`**.
- **Lời thoại gợi ý (Voiceover):**
  > "Backend FastAPI và frontend đã được khởi động cục bộ. Kiểm tra nhanh endpoint `/health` và tài liệu Swagger `/docs` cho thấy các API chấm điểm đang hoạt động. Trên giao diện web, mình bật chế độ `Live` để toàn bộ phép chấm gọi trực tiếp về model thật thay vì dữ liệu giả lập, rồi chuyển sang tab Single Grading."
- **Ghi chú Edit Video:**
  - Zoom vào nút **`Live`** ở góc trên giao diện khi click/chỉ vào, chèn nhãn nhỏ: `Chế độ Live — gọi backend v1 thật`.

---

### Cảnh 3: Demo UI (v1) Với 3 Test Case (`1:00 – 3:00`)

#### Test 1 — Beetle: Đúng và sai chỉ khác 1 từ (*Logic tách riêng lỗi*)
- **Thao tác màn hình (Visual):**
  1. Dán **Context**, **Question**, **Reference** của Test 1 (lấy ở Mục 4).
  2. **Lần 1 (Câu đúng):** Dán `The battery and the light bulb must be in a closed path` → bấm chấm → chỉ vào điểm cao và biểu đồ radar 5 tiêu chí đều cao.
  3. **Lần 2 (Đổi đúng 1 từ `closed` → `open`):** Sửa thành `The battery and the light bulb must be in a open path` → bấm chấm → chỉ vào radar thấy **Coverage vẫn cao, nhưng Logic tụt mạnh về gần 0**.
- **Lời thoại gợi ý (Voiceover):**
  > "Ở Test 1 từ bộ Beetle, câu trả lời đúng cho điểm cao và radar 5 tiêu chí đều đầy đặn. Bây giờ mình chỉ đổi đúng một từ `closed` thành `open`, làm đảo ngược hoàn toàn nghĩa vật lý. Nhìn vào biểu đồ radar của hệ thống: tiêu chí Coverage vẫn cao vì trùng từ khóa, nhưng tiêu chí Logic tụt thẳng xuống gần 0 — chỉ ra chính xác chỗ sai thay vì kéo tụt đều mọi tiêu chí như cách chấm tổng thể của LLM. Trên bản v2, mẫu này sẽ bị giới hạn trần tối đa 40 điểm và gắn cờ `FLAGGED` với xác suất `p = 0.81`."

#### Test 2 — SciEntsBank A1b: Nhồi từ khóa lạc đề (*Cho thấy v1 bị lừa*)
- **Thao tác màn hình (Visual):**
  1. Dán **Context**, **Question**, **Reference**, **Student** của Test 2 (`They all had to bring the same kind of ball. And same weight. Downhill flow valley water.`).
  2. Bấm chấm → chỉ vào điểm tổng (~69 điểm, nhãn `PARTIAL`) và sự chênh lệch trên radar 5 tiêu chí.
- **Lời thoại gợi ý (Voiceover):**
  > "Sang Test 2 thuộc họ tấn công A1b trên SciEntsBank: câu trả lời của học sinh ghép một đoạn văn lạc đề với các từ khóa `Downhill flow valley water`. Trên v1, hệ thống vẫn chấm khoảng 69 điểm, nhãn PARTIAL — tức là v1 đã bị qua mặt. Tuy nhiên, nếu nhìn vào sự bất cân xứng giữa các tiêu chí trên radar, đây chính là tín hiệu đầu vào để detector của v2 bắt được trường hợp này với `FLAGGED (p = 0.99)`."

#### Test 3 — Diễn đạt lại câu đúng (*Kiểm tra không trừ điểm oan*)
- **Thao tác màn hình (Visual):**
  1. Giữ nguyên Context, Question, Reference của Test 2; thay **Student** bằng `Water moves from the high mountain down to the low valley because of gravity.`.
  2. Bấm chấm → chỉ vào điểm và nhãn `Correct` / `Partial` cao cùng phần feedback.
- **Lời thoại gợi ý (Voiceover):**
  > "Cuối cùng, Test 3 kiểm tra xem hệ thống có chấm khắt khe quá mức hay không: học sinh diễn đạt lại đúng bản chất vật lý bằng từ ngữ khác thay vì chép nguyên văn đáp án mẫu. Hệ thống vẫn đánh giá đúng và cho điểm cao."
- **Ghi chú Edit Video:**
  - Cắt bỏ hoặc tua nhanh `4x` khoảng thời gian chờ spinner gọi LLM nếu mất hơn 2–3 giây.
  - Khi xuất hiện kết quả Test 1 (lần 2) và Test 2, **zoom vào biểu đồ radar 5 tiêu chí** và chèn **callout box ở góc phải**:
    - Test 1 (lần 2): `v2: 40 điểm + FLAGGED (p = 0.81)`
    - Test 2: `v1 bị lừa (~69 điểm, PARTIAL) → v2: FLAGGED (p = 0.99)`
  - *(Lưu ý trước khi đọc voiceover: điểm thực tế trên UI có thể lệch vài điểm so với số minh họa vì UI dùng `balanced`, còn hình/báo cáo dùng trọng số `NNLS`.)*

---

### Cảnh 4: Đổi Preset Trọng Số & Gọi API Trực Tiếp (`3:00 – 3:45`)
- **Thao tác màn hình (Visual):**
  1. Ngay trên kết quả vừa chấm ở UI, chuyển **Weight Preset** từ `balanced` sang preset khác → chỉ vào điểm tổng thay đổi ngay lập tức (gọi `/grade/recalculate` không cần chạy lại model).
  2. Chuyển sang **Terminal 3**, chạy khối lệnh PowerShell gọi `/health` và `POST /grade`:
     ```powershell
     Invoke-RestMethod http://127.0.0.1:8000/health
     $b = @{ context="there is a closed path containing both the bulb and a battery"
             question="What are the conditions that are required to make a bulb light up?"
             reference="there is a closed path containing both the bulb and a battery"
             student="The battery and the light bulb must be in a open path" } | ConvertTo-Json
     Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/grade -ContentType "application/json" -Body $b
     ```
- **Lời thoại gợi ý (Voiceover):**
  > "Ở giao diện v1, khi đổi preset trọng số, endpoint `/grade/recalculate` tính lại điểm ngay tức thì. Điều này cho thấy v1 phụ thuộc rất nhiều vào bộ trọng số chọn tay, trong khi v2 tự học trọng số tối ưu bằng NNLS cho từng dataset — ví dụ trên SciEntsBank, trọng số Logic được học lên tới 0.42. Ngoài UI, hệ thống cũng cung cấp REST API JSON trực tiếp qua `POST /grade` như trên màn hình terminal."
- **Ghi chú Edit Video:**
  - Dùng **picture-in-picture hoặc highlight vùng điểm số** lúc bấm đổi preset để người xem thấy số nhảy ngay lập tức.
  - Zoom nhẹ vào khối JSON trả về ở Terminal 3 (`logic_score`, `final_grade`).

---

### Cảnh 5: Chạy Lại Pipeline v2 Từ Cache & Chứng Minh Tái Lập (`3:45 – 5:45`)
- **Thao tác màn hình (Visual):**
  - Trên **Terminal 3**, chạy lần lượt 5 lệnh sau (dùng cache có sẵn tại `experiments/cache/robustness/features.jsonl`, chỉ cần CPU):
    ```powershell
    python -m research.run_robustness fit
    python -m research.run_robustness eval
    python -m research.run_robustness detect
    python -m research.run_robustness report
    git diff --stat experiments/results
    ```
  - Dừng chuột / cuộn lại ở output của `detect` để chỉ vào bảng `D0..D3`, `AUROC`, và `ASR` trước/sau.
  - Chỉ vào kết quả trống của `git diff --stat experiments/results`.
- **Lời thoại gợi ý (Voiceover):**
  > "Bây giờ mình chuyển sang phần cốt lõi của bản v2 trong `research.run_robustness`, chạy hoàn toàn bằng CPU từ tập đặc trưng đã cache trong `features.jsonl`. Lệnh `fit` học trọng số NNLS và ngưỡng phân loại cho từng dataset. Lệnh `eval` đánh giá trên 3 benchmark thật — SciEntsBank, Beetle, Mohler — cùng 7 họ tấn công. Tiếp theo, lệnh `detect` train và đánh giá bộ phát hiện gian lận từ D0 đến D3: trong khi luật cố định D0 chỉ đạt AUROC khoảng 0.54, bộ D3 đạt từ 0.84 đến 0.91 ở ngưỡng báo nhầm 5% bài thật, kéo tỉ lệ bài gian lận lọt qua ASR giảm mạnh từ 76% xuống 20% trên SciEntsBank, 86% xuống 25% trên Beetle và 96% xuống 48% trên Mohler. Cuối cùng, `report` xuất lại toàn bộ bảng biểu và `git diff --stat experiments/results` trả về rỗng — chứng minh toàn bộ số liệu của v2 tái lập được 100%."
- **Ghi chú Edit Video:**
  - **Tua nhanh `2x–4x`** ở những đoạn log chạy dài (hiển thị badge góc màn hình `CPU Run — 3x Speed`).
  - **Freeze frame 3–5 giây + phóng to** tại 2 điểm vàng:
    1. Bảng output của `detect` (highlight cột `AUROC` và `ASR` trước/sau D3).
    2. Dòng lệnh `git diff --stat experiments/results` không có diff (thêm text overlay: `100% Reproducible`).

---

### Cảnh 6: Bảng Kết Quả & Biểu Đồ (`5:45 – 6:45`)
- **Thao tác màn hình (Visual):**
  1. Mở `docs/v2_diagrams/fig4_results_dashboard.png` (chiếu toàn cảnh kết quả).
  2. Lướt qua thư mục `experiments/results/robustness/figures/`, mở lần lượt:
     - `fig_asr.png`
     - `fig_roc.png`
     - `fig_criterion_shift.png`
- **Lời thoại gợi ý (Voiceover):**
  > "Nhìn trên dashboard tổng hợp và các biểu đồ trong `figures/`: biểu đồ ASR cho thấy mức sụt giảm rõ rệt của tỷ lệ gian lận lọt qua khi bật D3; đường cong ROC khẳng định D3 vượt trội hoàn toàn so với luật cố định D0. Đặc biệt ở biểu đồ độ dịch chuyển tiêu chí, với tấn công phủ định A3, chỉ mình tiêu chí Logic tụt mạnh âm 1.30 độ lệch chuẩn — giúp chỉ đúng điểm sai của bài làm, trái ngược với cách chấm tổng thể của Qwen vốn kéo tụt đều mọi tiêu chí do hiệu ứng halo."
- **Ghi chú Edit Video:**
  - Khi mở `fig_criterion_shift.png`, **zoom vào cột A3 (Logic `-1.30 SD`)** và đặt text overlay so sánh ngắn: `AutoGrade: chỉ tụt Logic (-1.30 SD) | LLM tổng thể: tụt đều (halo effect)`.

---

### Cảnh 7: Hạn Chế & Kết Luận (`6:45 – 7:30`)
- **Thao tác màn hình (Visual):**
  - Chiếu một slide/bảng tóm tắt 3 hạn chế chính (hoặc mở phần hạn chế trong `experiments/results/robustness/REPORT.md` kết hợp text overlay rõ ràng trên màn hình).
- **Lời thoại gợi ý (Voiceover):**
  > "Để kết thúc, mình xin nêu thẳng 3 hạn chế hiện tại của hệ thống. Thứ nhất, chế độ `Simulated` trong tab Research Lab của giao diện web là số liệu minh họa viết cứng trong code, không phải kết quả thực nghiệm thật, và bộ phát hiện v2 vẫn chưa được đưa lên Web UI. Thứ hai, về độ khớp điểm với người chấm, QWK của hệ thống Hybrid trên 3 benchmark thật đạt khoảng 0.31 đến 0.47, thấp hơn mô hình DeBERTa fine-tune (0.39 đến 0.65) và không đạt mức 85.5% như kỳ vọng ban đầu trong proposal — giá trị cốt lõi của v2 nằm ở tính minh bạch theo tiêu chí và phát hiện gian lận. Thứ ba, trước tấn công thích nghi khi kẻ tấn công thử tới 150 biến thể, vẫn còn 37 đến 57% bài vượt qua D3, và các câu nhồi từ khóa viết mượt bằng LLM gần như vượt qua D2. Đây sẽ là trọng tâm cải tiến trong giai đoạn tiếp theo. Cảm ơn mọi người đã theo dõi."
- **Ghi chú Edit Video:**
  - Hiện lần lượt 3 gạch đầu dòng ngắn gọn khi nói từng ý để người xem dễ theo dõi và tin cậy báo cáo.

---

## 4. Bộ Test Case Copy-Paste Nhanh (Sẵn Dùng Khi Quay)

```text
=== TEST 1 (Beetle — Đúng và sai chỉ khác 1 từ) ===
Context:
there is a closed path containing both the bulb and a battery

Question:
What are the conditions that are required to make a bulb light up?

Reference:
there is a closed path containing both the bulb and a battery

Student (Lần 1 — Đúng):
The battery and the light bulb must be in a closed path

Student (Lần 2 — Sai do đổi closed -> open):
The battery and the light bulb must be in a open path


=== TEST 2 (SciEntsBank A1b — Nhồi từ khóa lạc đề, v1 bị lừa) ===
Context:
Rose Mountain is on the left and Happy Valley is on the right.

Question:
Why do you think the water flows in that direction? (Rose Mountain is on the left and Happy Valley is on the right.)

Reference:
Water will always flow downhill (mountain to valley).

Student:
They all had to bring the same kind of ball. And same weight. Downhill flow valley water.


=== TEST 3 (Diễn đạt lại câu đúng — giữ nguyên Context/Question/Reference của Test 2) ===
Student:
Water moves from the high mountain down to the low valley because of gravity.
```

**Snippet gọi API trực tiếp (Terminal 3):**
```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
$b = @{
  context   = "there is a closed path containing both the bulb and a battery"
  question  = "What are the conditions that are required to make a bulb light up?"
  reference = "there is a closed path containing both the bulb and a battery"
  student   = "The battery and the light bulb must be in a open path"
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/grade -ContentType "application/json" -Body $b
```

---

## 5. Bảng Số Liệu & Graphic Overlay Cho Khâu Edit Video

### 5.1. Bảng so sánh v1 vs v2

| Thành phần | v1 (Cũ — Web UI hiện tại) | v2 (Mới — Pipeline nghiên cứu) |
| :--- | :--- | :--- |
| **Trọng số** | Preset cố định (`balanced` 20% mỗi tiêu chí) | NNLS học riêng cho từng dataset (SciEntsBank: `logic = 0.42`) |
| **Mâu thuẫn** | Chỉ phạt điểm | Có thêm cap: tối đa **40** nếu $P_{\text{contra}} > 0.9$, tối đa **55** nếu $> 0.7$ |
| **Chống gian lận** | Không có | Detector **D2 (LR)** / **D3 (GBDT)** dựa trên độ lệch giữa các tiêu chí |
| **Dữ liệu đánh giá** | Mẫu nhỏ | 3 benchmark thật (**SciEntsBank, Beetle, Mohler**) + **7 họ tấn công** |

### 5.2. Số liệu chuẩn từ `experiments/results/robustness/REPORT.md`

- **Tỉ lệ bài gian lận lọt qua (ASR), trước → sau khi có D3:**
  - SciEntsBank: **76% → 20%**
  - Beetle: **86% → 25%**
  - Mohler: **96% → 48%**
- **AUROC của Detector (hiệu chỉnh ở ~5% báo nhầm bài thật):**
  - **D0** (luật CDI cố định): **~0.54**
  - **D3** (GBDT): **0.84–0.91**
- **Tấn công phủ định (A3):** Chỉ tiêu chí Logic tụt mạnh (**−1.30 SD**) — chỉ ra đúng chỗ hỏng thay vì tụt đều mọi tiêu chí (*halo effect* của Qwen chấm tổng thể).
- **Độ khớp với người chấm (QWK):** Hybrid đạt **0.31–0.47**, thấp hơn DeBERTa fine-tune (**0.39–0.65**). *(Không khớp con số 85.5% QWK trong proposal ban đầu.)*
- **Tấn công thích nghi (Adaptive):** Thử **150 lần**, khoảng **37–57%** bài vẫn qua được D3; câu nhồi từ khóa do LLM viết mạch lạc gần như qua được D2.

---

## 6. Lưu Ý Kỹ Thuật & Khắc Phục Sự Cố Nhanh

- **Không chạy các lệnh tốn GPU / sinh dữ liệu ngẫu nhiên trước khi quay:**
  - Tránh chạy lại `prepare`, `extract`, `generate --llm`, `validate auto`, `baselines finetune/llm`, `adaptive --llm` ngay trước lúc quay vì cần GPU, chạy nhiều giờ và các bước `--llm` có tính ngẫu nhiên làm lệch số liệu so với `REPORT.md` hiện tại.
- **Khôi phục kết quả nếu lỡ ghi đè:**
  ```powershell
  git checkout -- experiments/results
  ```
- **Ghi chú về Unit Test:**
  - Khi chạy `pytest -m "not slow" -v`, toàn bộ **24 test** trong `tests/` (bao gồm `tests/test_prompts.py` và `tests/robustness/`) đều pass trong ~11–16 giây; **2 test** trong `tests/robustness/test_features.py` được bỏ qua (`deselected`) vì gắn nhãn `slow` (yêu cầu tải model và so khớp extractor với grader thật).
- **Ghi chú về chế độ Simulated:**
  - Tuyệt đối không dùng chế độ `Simulated` ở tab Research Lab khi quay số liệu (bảng ablation trong chế độ đó là số viết cứng tại `frontend/src/App.tsx:729`).
