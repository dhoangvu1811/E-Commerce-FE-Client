# FRS - FR-02: Xác minh tài khoản và khôi phục mật khẩu

## 1. Thông tin chức năng
- Mã chức năng: `FR-02`
- Tên chức năng: `Xác minh email và khôi phục mật khẩu`
- Module: `Authentication Recovery`
- Mức ưu tiên: `Must Have`
- Phiên bản tài liệu: `v1.0`
- Ngày cập nhật: `2026-04-13`
- Trạng thái: `Draft`

## 2. Mục tiêu nghiệp vụ
Đảm bảo người dùng có thể kích hoạt tài khoản qua email xác minh, lấy lại quyền truy cập khi quên mật khẩu, và thiết lập mật khẩu mới an toàn bằng token có thời hạn.

## 3. Phạm vi
### 3.1 In Scope
- Gửi lại email xác thực tài khoản.
- Xác minh tài khoản bằng link chứa `email` và `token`.
- Gửi yêu cầu quên mật khẩu.
- Đặt lại mật khẩu bằng link khôi phục.
- Điều hướng người dùng về trang đăng nhập sau khi xử lý thành công.

### 3.2 Out of Scope
- Đăng ký/đăng nhập/đăng xuất (`FR-01`).
- Quản lý phiên đa thiết bị (`FR-03`).
- Đổi mật khẩu khi đã đăng nhập (`User Profile`).
- MFA/2FA.

## 4. Tác nhân
- `Guest`: Người dùng chưa đăng nhập.
- `Registered User`: Người dùng đã có tài khoản local.
- `Auth API`: Backend xử lý token, email và mật khẩu.
- `Mail Service`: Hệ thống gửi email xác thực/khôi phục.

## 5. Phụ thuộc
- Backend cung cấp các endpoint auth recovery.
- Cấu hình biến môi trường `NEXT_PUBLIC_API_URL`.
- Mail service hoạt động bình thường để gửi link.
- Frontend có thể đọc query params từ URL (`email`, `token`).

## 6. Tiền điều kiện và hậu điều kiện
### 6.1 Tiền điều kiện
- Người dùng có tài khoản local hợp lệ để thực hiện verify/recovery.
- Người dùng truy cập đúng link từ email với đầy đủ tham số cần thiết.

### 6.2 Hậu điều kiện
- Sau verify thành công:
  - Trạng thái tài khoản được kích hoạt ở backend.
  - Người dùng được điều hướng về trang `signin`.
- Sau reset password thành công:
  - Mật khẩu mới có hiệu lực.
  - Người dùng được yêu cầu đăng nhập lại tại `signin`.

## 7. Yêu cầu chức năng chi tiết

### FR-02.1 - Gửi lại email xác thực
Mô tả: Người dùng nhập email để nhận lại link xác thực tài khoản.

Input:
- `email` (bắt buộc, đúng định dạng).

Xử lý:
1. Validate email tại form `resend-verification`.
2. Gọi `POST /users/send-verification-email`.
3. Nếu thành công, hiển thị trạng thái đã gửi email.

Output:
- Thành công: hiển thị màn hình xác nhận đã gửi email.
- Thất bại: hiển thị thông báo lỗi từ API.

### FR-02.2 - Xác minh tài khoản qua link
Mô tả: Người dùng mở link xác minh từ email.

Input:
- Query params: `email`, `token`.

Xử lý:
1. FE đọc `email`, `token` từ URL.
2. Nếu thiếu tham số, hiển thị trạng thái lỗi ngay.
3. Nếu đủ tham số, gọi `GET /users/verify-account` (kèm params).
4. Nếu thành công, hiển thị trạng thái `success` và tự động chuyển đến `signin` sau 3 giây.

Output:
- Thành công: tài khoản được xác minh.
- Thất bại: hiển thị lý do và cung cấp link gửi lại email xác thực.

### FR-02.3 - Yêu cầu quên mật khẩu
Mô tả: Người dùng yêu cầu gửi link đặt lại mật khẩu qua email.

Input:
- `email` (bắt buộc, đúng định dạng).

Xử lý:
1. Người dùng mở trang `forgot-password`.
2. Nhập email và submit form.
3. FE gọi `POST /users/forgot-password`.
4. Nếu thành công, hiển thị thông báo kiểm tra email.

Output:
- Thành công: hiển thị trạng thái đã gửi hướng dẫn khôi phục.
- Thất bại: hiển thị thông báo lỗi từ API.

### FR-02.4 - Đặt lại mật khẩu
Mô tả: Người dùng đặt mật khẩu mới bằng token nhận qua email.

Input:
- Query params: `email`, `token`.
- Form body: `newPassword`, `confirmPassword`.

Xử lý:
1. FE kiểm tra có đủ `email` và `token` trong URL.
2. Nếu thiếu, hiển thị lỗi link không hợp lệ và điều hướng về `forgot-password`.
3. Validate mật khẩu mới:
   - Tối thiểu 8 ký tự.
   - Có ít nhất 1 chữ cái và 1 số.
4. Validate `confirmPassword` phải trùng `newPassword`.
5. Gọi `POST /users/reset-password`.
6. Nếu thành công, hiển thị toast và tự động chuyển về `signin`.

Output:
- Thành công: mật khẩu mới được cập nhật.
- Thất bại: hiển thị lỗi từ API (token hết hạn, token sai, dữ liệu không hợp lệ).

### FR-02.5 - Kiểm soát trạng thái giao diện
Mô tả: Hệ thống phải phản hồi rõ ràng theo từng trạng thái xử lý.

Yêu cầu:
- `Verify Account` có 3 trạng thái rõ ràng: `loading`, `success`, `error`.
- Form `Forgot/Reset/Resend` có trạng thái `loading` để tránh submit lặp.
- Điều hướng sau thành công phải diễn ra tự động theo thời gian quy định.

## 8. Luồng chính

### Luồng LF-01: Gửi lại email xác thực
1. User vào `resend-verification`.
2. Nhập email hợp lệ.
3. FE gọi API gửi email xác thực.
4. FE hiển thị màn hình xác nhận đã gửi.

### Luồng LF-02: Xác minh tài khoản thành công
1. User click link xác minh trong email.
2. FE mở `verify-account` với `email` + `token`.
3. FE gọi API verify.
4. FE hiển thị thành công và redirect `signin`.

### Luồng LF-03: Quên mật khẩu
1. User vào `forgot-password` từ `signin`.
2. Nhập email và submit.
3. FE gọi API forgot-password.
4. FE hiển thị màn hình hướng dẫn kiểm tra email.

### Luồng LF-04: Đặt lại mật khẩu thành công
1. User click link reset trong email.
2. FE mở `reset-password` với `email` + `token`.
3. User nhập mật khẩu mới và xác nhận.
4. FE gọi API reset-password.
5. FE thông báo thành công và redirect `signin`.

## 9. Luồng thay thế và ngoại lệ

### EX-01: Link xác minh/khôi phục thiếu tham số
- Điều kiện: thiếu `email` hoặc `token` trên URL.
- Kết quả: FE hiển thị lỗi link không hợp lệ; không gọi API xử lý chính.

### EX-02: Token không hợp lệ hoặc hết hạn
- Điều kiện: API verify/reset trả lỗi token.
- Kết quả: FE hiển thị thông báo lỗi; user được hướng dẫn gửi lại email hoặc yêu cầu link mới.

### EX-03: Email không đủ điều kiện gửi verify lại
- Điều kiện: email không tồn tại hoặc đã xác thực trước đó.
- Kết quả: API trả lỗi, FE hiển thị thông báo lỗi.

### EX-04: Mật khẩu mới không đạt chuẩn
- Điều kiện: `newPassword` không đúng regex hoặc `confirmPassword` không khớp.
- Kết quả: FE chặn submit và hiển thị lỗi validation tại form.

### EX-05: Lỗi hệ thống/mạng
- Điều kiện: timeout hoặc lỗi server.
- Kết quả: interceptor hiển thị toast lỗi chung, user có thể thử lại.

## 10. Business Rules
- `BR-01`: Email phải đúng định dạng trước khi gửi request.
- `BR-02`: Verify account yêu cầu đủ `email` và `token`.
- `BR-03`: Token xác minh có thời hạn và chỉ dùng được theo chính sách backend.
- `BR-04`: Reset password yêu cầu đủ `email`, `token`, `newPassword`, `confirmPassword`.
- `BR-05`: `confirmPassword` phải trùng `newPassword`.
- `BR-06`: Mật khẩu mới phải có tối thiểu 8 ký tự, có chữ cái và số.
- `BR-07`: Sau verify/reset thành công, hệ thống phải điều hướng về `signin`.
- `BR-08`: Lỗi API được hiển thị thống nhất thông qua interceptor.

## 11. Mapping API
| Chức năng | Method | Endpoint |
|---|---|---|
| Gửi lại email xác thực | `POST` | `/users/send-verification-email` |
| Xác minh tài khoản | `GET` | `/users/verify-account` |
| Quên mật khẩu | `POST` | `/users/forgot-password` |
| Đặt lại mật khẩu | `POST` | `/users/reset-password` |

## 12. Mapping UI/Route
| Màn hình | Route | Mục đích |
|---|---|---|
| Resend Verification | `/resend-verification` | Gửi lại email xác thực |
| Verify Account | `/verify-account` | Xử lý xác minh bằng token |
| Forgot Password | `/forgot-password` | Khởi tạo quy trình khôi phục mật khẩu |
| Reset Password | `/reset-password` | Thiết lập mật khẩu mới |

## 13. Yêu cầu dữ liệu và trạng thái
- Dữ liệu request:
  - `SendVerificationEmailRequest`: `email`
  - `VerifyAccountRequest`: `email`, `token`
  - `ForgotPasswordRequest`: `email`
  - `ResetPasswordRequest`: `email`, `token`, `newPassword`, `confirmPassword`
- Trạng thái UI tối thiểu:
  - `loading` cho các thao tác submit.
  - `success` cho màn hình gửi mail thành công.
  - `status` (`loading/success/error`) cho màn hình verify account.

## 14. Tiêu chí chấp nhận (Acceptance Criteria)

### AC-01 - Gửi lại email xác thực thành công
- Given user chưa xác thực tài khoản
- When nhập email hợp lệ và submit ở `resend-verification`
- Then hệ thống gọi API thành công và hiển thị màn hình xác nhận đã gửi email

### AC-02 - Xác minh tài khoản thành công
- Given user mở link có `email` và `token` hợp lệ
- When FE gọi verify-account
- Then hệ thống hiển thị thành công và tự động chuyển về `signin` sau 3 giây

### AC-03 - Xác minh thất bại do token lỗi
- Given user mở link có token hết hạn hoặc sai
- When FE gọi verify-account và nhận lỗi
- Then hệ thống hiển thị trạng thái lỗi và cung cấp link `resend-verification`

### AC-04 - Quên mật khẩu thành công
- Given user có email hợp lệ
- When submit form `forgot-password`
- Then hệ thống gọi API thành công và hiển thị thông báo kiểm tra email

### AC-05 - Reset password thành công
- Given user mở link reset hợp lệ
- When nhập mật khẩu mới hợp lệ và xác nhận đúng
- Then hệ thống cập nhật mật khẩu thành công và chuyển về `signin`

### AC-06 - Reset password với link không hợp lệ
- Given URL thiếu `email` hoặc `token`
- When mở trang `reset-password`
- Then hệ thống hiển thị thông báo lỗi link và nút yêu cầu link mới

## 15. Ràng buộc triển khai hiện tại
- Tài liệu auth tổng hợp hiện tại mô tả chi tiết verify email, nhưng chưa mô tả chi tiết forgot/reset như một section riêng.
- Thông báo trên UI đang ở trạng thái mixed EN/VI giữa các màn hình.
- Không có cơ chế chống spam ở frontend; kiểm soát rate limit phụ thuộc backend.
- `VerifyAccount` dùng cờ nội bộ để tránh gọi verify nhiều lần khi component re-render.

## 16. Traceability (Code Reference)
- API layer: `src/apis/endpoints.ts`, `src/apis/axiosInstance.ts`
- Service: `src/services/auth.service.ts`
- State: `src/redux/slices/authSlice.ts`
- Types: `src/types/auth.type.ts`
- UI Verify/Resend:
  - `src/components/Auth/VerifyAccount/index.tsx`
  - `src/components/Auth/ResendVerification/index.tsx`
- UI Forgot/Reset:
  - `src/components/Auth/ForgotPassword/index.tsx`
  - `src/components/Auth/ResetPassword/index.tsx`
- Route pages:
  - `src/app/(site)/(pages)/verify-account/page.tsx`
  - `src/app/(site)/(pages)/resend-verification/page.tsx`
  - `src/app/(site)/(pages)/forgot-password/page.tsx`
  - `src/app/(site)/(pages)/reset-password/page.tsx`