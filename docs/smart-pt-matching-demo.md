# JimFort · Kịch bản thuyết trình 15 phút

## Chuẩn bị trước buổi học

Dùng môi trường thử nghiệm riêng theo [hướng dẫn cài đặt](smart-pt-matching.md). Chạy `npm run dev:app`. Mở hai hồ sơ trình duyệt, một cho hội viên và một cho quản lý. Đặt sẵn cửa sổ hội viên ở chiều rộng điện thoại.

1. Dùng tài khoản Owner của môi trường thử nghiệm để tạo một cơ sở, một Manager và bốn tài khoản đăng nhập PT tại cùng cơ sở. Dùng email thử nghiệm riêng và mật khẩu tạm. Tạo gói PT sáu buổi. Tạo một hội viên tại cơ sở đó. Không dùng hồ sơ nhân viên không có tài khoản đăng nhập.
2. Đăng nhập Manager, mở Staffs, chọn từng PT và lưu phần Trainer matching theo bảng dưới. Để lịch trống trong ba tuần tới. Dùng múi giờ Việt Nam.
3. Kiểm tra khóa PT_AI_KEY ở phía máy chủ bằng lệnh kiểm thử trực tiếp trong tài liệu kỹ thuật. Không chiếu tệp môi trường lên màn hình. Nếu chưa có khóa, nói rõ đang trình diễn thuật toán dự phòng.
4. Hội viên chọn gói có PT. Dừng ở bước điền nguyện vọng. Chuẩn bị thêm một yêu cầu dự phòng bằng tài khoản thử nghiệm khác để có thể diễn tập lại.

| PT giả lập | Chuyên môn | Trình độ | Thứ Hai | Thứ Tư | Trần buổi/tuần |
|---|---|---|---|---|---:|
| An | endurance | advanced | 08–12 | 08–12 | 8 |
| Bình | strength, muscle gain, beginner coaching | beginner | 08–12 | 08–12 | 8 |
| Chi | strength | beginner | 08–12 | 08–12 | 6 |
| Duy | strength, muscle gain | beginner | 14–18 | 14–18 | 8 |

## Phút 0–5 · Tổng quan

- **0–1** Giới thiệu bài toán quản lý nhiều cơ sở. Owner quản lý cơ sở, Manager điều phối, PT theo dõi lịch, Member chọn gói và phản hồi.
- **1–3** Theo một hành trình từ chọn gói, gửi nguyện vọng, đề xuất PT, xác nhận, thanh toán đến lịch tập. Nhấn mạnh mỗi vai trò nhìn thấy dữ liệu phù hợp.
- **3–4** Đổi từ màn hình quản lý sang điện thoại của hội viên. Cho xem lịch, trạng thái và thông báo.
- **4–5** Giới thiệu Next.js, React, Supabase Auth, PostgreSQL và Realtime. Đặt câu hỏi chuyển đoạn “Nếu hai PT cùng rảnh hôm nay, làm sao biết ai phù hợp trong cả sáu buổi?”

## Phút 5–10 · Demo AI Smart PT Matching

| Thời gian | Thao tác và lời dẫn |
|---|---|
| 5:00–5:45 | Hội viên chọn beginner, PT ưu tiên Bình, thứ Hai và thứ Tư 09:00–10:00. Nhập “Tôi muốn tăng cơ và tăng sức mạnh. Tôi mới bắt đầu tập.” Ghi chú “Nếu cần tôi có thể tập thứ bảy.” Gửi nguyện vọng. |
| 5:45–6:30 | Manager mở /request, chọn yêu cầu, bấm Create response rồi Generate AI Recommendations. Chỉ ra các mục tiêu AI trích xuất. Thứ Bảy chưa có khung giờ xác nhận nên hệ thống không tự thêm. |
| 6:30–7:30 | So sánh ba thẻ và lý do loại Duy. Duy có chuyên môn phù hợp nhưng chỉ làm buổi chiều. Mở hồ sơ Duy ở tab chuẩn bị trước để đối chiếu. Giải thích trọng số 35% mục tiêu, 35% lịch, 15% sở thích, 15% tải PT. Điểm là chỉ số xếp hạng, không dự báo kết quả tập. |
| 7:30–8:15 | Kiểm tra ngày bắt đầu, hai buổi mỗi tuần, tổng sáu buổi và tải cao nhất. Bấm Apply Recommendation. Chỉnh lời nhắn hoặc thử sửa giờ rồi trả lại giờ ban đầu. Cho thấy chưa có đề xuất nào được gửi. |
| 8:15–9:00 | Bấm Send response. Chuyển sang Member, mở chi tiết gói và chấp nhận. Trạng thái chuyển sang chờ thanh toán. Chỉ sau khi thanh toán thử nghiệm được xác nhận mới có lịch buổi tập. |
| 9:00–10:00 | Mở sơ đồ kỹ thuật. Mô hình đọc ngôn ngữ và chọn câu giải thích từ dữ kiện đã xác minh. Máy chủ tính điểm và kiểm tra từng ngày. PostgreSQL khóa PT và hội viên khi ghi. Hai quản lý gửi cùng giờ trong bài thử cục bộ, chỉ một giao dịch thành công. |

## Phút 10–15 · Câu hỏi dự kiến

**Nếu AI lỗi thì sao?** Hệ thống cho biết phần nào không khả dụng. Các tiêu chí có dữ liệu vẫn được tính. Quản lý kiểm tra ghi chú gốc và có thể đề xuất thủ công.

**Có thể bịa bằng cấp hay sửa điểm không?** Phần giải thích chỉ được chọn nguyên câu từ danh sách đã kiểm tra cho từng PT. Hàm tính điểm không nhận điểm từ mô hình. Mô hình vẫn có thể hiểu sai mục tiêu nên cần bước xem lại.

**Có chịu tải được không?** Đưa bảng đo trong tài liệu kỹ thuật. Ở mức 32 yêu cầu đồng thời, p95 là 4,50 ms trên máy cục bộ cho HTTP và thuật toán với bốn PT giả lập. Chưa đo toàn hệ thống hoặc cân bằng tải trên Vercel. Các máy chủ dùng chung hạn mức và khóa PostgreSQL. Bộ nhớ đệm AI chỉ dùng trong từng tiến trình.

**Hiệu quả hơn chọn người đầu tiên thế nào?** Cả hai cách tìm được lịch đầy đủ cho 3/4 tình huống. Điểm trung bình trên ba tình huống đó tăng từ 66,7 lên 93,7 theo chính công thức của nhóm. Mẫu nhỏ này chưa chứng minh hiệu quả tập luyện thực tế.

**Nếu không có lịch?** Cho xem lý do loại. Khi có phương án ít buổi hơn, quản lý chỉ dùng để trao đổi. Hội viên cần cập nhật nguyện vọng trước khi gửi đề xuất mới.
