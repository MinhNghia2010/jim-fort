# Member AI Workouts

Sign in with a Member account. Choose **Overview → AI Workouts** or **Schedule → AI Workouts**. The route is [/workouts](http://localhost:3000/workouts). No PT purchase or trainer setup is required.

## Five-minute presentation

| Time | Demo |
|---|---|
| 0–1 min | Đăng nhập bằng tài khoản hội viên. Giới thiệu nhu cầu tự lên lịch tập khi chưa có PT. Mở AI Workouts trên Overview. |
| 1–2 min | Chọn Build strength, Beginner, Full gym. Chọn 30 phút, thứ Hai, thứ Tư và Chủ nhật. Kiểm tra tổng thời gian trong tuần. |
| 2–3 min | Bấm Generate workout. Chỉ ra nhãn AI-selected exercises, các bài tập, số hiệp và thời gian. Giải thích vì sao Chủ nhật và thứ Hai không cùng là ngày tập sức mạnh. |
| 3–4 min | Đổi một bài tập bằng nút mũi tên xoay. Bấm Save workout. Mở Schedule và chọn Open routine. Lịch tự tập tách biệt với buổi PT. |
| 4–5 min | Đổi thiết bị sang Bodyweight rồi tạo lại để so sánh. Bấm Discard changes để giữ lịch cũ. Giải thích mô hình chỉ chọn trong danh sách phù hợp, máy chủ kiểm tra kết quả và Supabase bảo vệ dữ liệu theo tài khoản. |

## Local setup on this Mac

The current .env.local contains a separate random token for the loopback server. Keep it private. This is not a paid provider key. When the services are stopped, start each in its own terminal from the project folder.

```sh
bash scripts/workout-ai.sh
```

```sh
npm run dev:app
```

The Apple Silicon launcher verifies and starts [llama.cpp](https://github.com/ggml-org/llama.cpp/releases/tag/b13171) with [Qwen2.5 1.5B Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) on 127.0.0.1 port 18451. The cache in node_modules/.cache/jimfort-ai is excluded from Git. Reinstalling dependencies may clear the cache. The launcher downloads it again when missing. On another Apple Silicon Mac, set PT_AI_URL to http://127.0.0.1:18451/v1/chat/completions, PT_AI_MODEL to jimfort-qwen and PT_AI_KEY to a new random token prefixed with jimfort-local-. Never use a paid key with this launcher.

Check `curl http://127.0.0.1:18451/health`. Run `node --env-file=.env.local --import tsx --test tests/workouts/plan.test.ts` for the live model tests. The browser harness uses built CSS, Chrome, Playwright and simulated persistence. Run `node --env-file=.env.local --import tsx tests/workouts/ui.mjs` with PLAYWRIGHT_PATH set to your Playwright installation. The database test uses the same MATCH_PG setup as [the PT tests](smart-pt-matching.md).

## Design and limits

- The shared provider sends only preset questionnaire answers and exercise options. Zod limits the model to exercises available for the selected equipment. The scheduler chooses evenly spaced strength days including the Sunday/Monday boundary. A standard template appears with an explicit label if generation fails.
- The weekly routine repeats. Swaps affect all matching exercises. Times include warm-up, strength blocks with rest, cardio and cool-down. No appointments are reserved. The planner does not account for existing PT bookings, injuries, medical needs or training history.
- One plan per member is stored in public.member_workout_plans. Replacing a plan overwrites the previous routine. RLS restricts access to its owner. The generation quota is six per minute per active member. The migration is [20261214133000_member_workouts.sql](../supabase/migrations/20261214133000_member_workouts.sql).
- For hosted deployments configure the three PT_AI variables with a hosted structured-output endpoint and its own credential. Vercel cannot reach the Mac's loopback server. Both manager matching and member planning use this provider. Do not publish the local token.
