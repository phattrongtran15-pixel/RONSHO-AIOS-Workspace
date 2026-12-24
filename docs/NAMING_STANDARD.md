# RONSHO-AIOS Global Standard Naming Contract

Every visible surface in RONSHO-AIOS follows multinational corporate clarity:

1. **No Internal Jargon in Navigation:** Remove internal codenames (`WRK-*`, `GP-07`, `Q1-Q4`, `B01-B10`, `C4`, `7+1`, `14-Col`, `43 Models`, `Gen 3`, `DLQ`, `Cầu Dao`, `Địa Chính`, `Kho Vũ Khí`, `Sổ Truyền Thừa`). Use plain Global Standard names understandable by any operator or AI without prior context.
2. **Concise Sidebar Labels:** 2–4 plain words per folder/sheet (`AI Chat`, `Task Board`, `Quality Assurance`, `Model Routing`, `Automation Builder`, `Scheduled Jobs`, `Compliance Scanner`, `System Health`).
3. **Corporate Dual-Layer Tables:** Keep table headers (`<th>`) and technical status tokens in canonical English while keeping narrative descriptions and vernacular cleanly in Vietnamese (`VI`) or 100% English (`EN`).
4. **Uniform Action Verbs:** Use `Resume`, `Pause`, `Cancel`, `Create`, `Run Now`, `Save`, `Export` consistently across drawers, cards, and modals.
5. **Automated Chat Session Titles:** Every chat session is auto-titled by Python (`ws_chat_title_namer.py`) within **3–7 words (<= 42 chars)** with a domain tag.
