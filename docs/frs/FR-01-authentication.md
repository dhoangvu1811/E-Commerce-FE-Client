# FRS - FR-01: Xác thực người dùng (Authentication)

## 1. Thông tin chức năng
- Mã chức năng: `FR-01`
- Tên chức năng: `Đăng ký/Đăng nhập/Đăng xuất/OAuth`
- Module: `Authentication`
- Mức ưu tiên: `Must Have`
- Phiên bản tài liệu: `v1.0`
- Ngày cập nhật: `2026-04-13`
- Trạng thái: `Draft`

## 2. Mục tiêu nghiệp vụ
Cho phép người dùng truy cập hệ thống an toàn bằng tài khoản cục bộ hoặc OAuth (Google/Facebook), duy trì phiên đăng nhập dựa trên cookie bảo mật, và thoát phiên đúng chuẩn.

## 3. Phạm vi
### 3.1 In Scope
- Tạo tài khoản bằng email/password.
- Đăng nhập bằng email/password.
- Đăng nhập bằng Google OAuth.
- Đăng nhập bằng Facebook OAuth.
- Đăng xuất khỏi phiên hiện tại.
- Tự động làm mới access token khi hết hạn.
- Điều hướng trang thành công/thất bại OAuth.

### 3.2 Out of Scope
- Xác minh email (`FR-02`).
- Quên mật khẩu/đặt lại mật khẩu (`FR-02`).
- Quản lý phiên đa thiết bị (`FR-03`).
- MFA/2FA.
- SSO doanh nghiệp.

## 4. Tác nhân
- `Guest`: Người dùng chưa đăng nhập.
- `Authenticated User`: Người dùng đã đăng nhập thành công.
- `OAuth Provider`: Google/Facebook.
- `Auth API`: Hệ thống backend xác thực.

## 5. Phụ thuộc
- Backend Auth API hoạt động và trả cookie đúng cấu hình.
- Cấu hình biến môi trường:
	- `NEXT_PUBLIC_API_URL`
- Cấu hình OAuth ở backend (Google/Facebook).
- Trình duyệt cho phép gửi cookie cross-site theo chính sách backend.

## 6. Tiền điều kiện và hậu điều kiện
### 6.1 Tiền điều kiện
- Frontend truy cập được Auth API.
- Người dùng có kết nối mạng ổn định.

### 6.2 Hậu điều kiện
- Sau đăng nhập thành công:
	- `accessToken` và `refreshToken` được thiết lập bằng HttpOnly cookie từ backend.
	- Redux state xác định `isAuthenticated = true`.
- Sau đăng xuất thành công:
	- Cookie phiên bị xóa ở backend.
	- Redux state auth/cart/wishlist được reset theo logic hiện tại.

## 7. Yêu cầu chức năng chi tiết

### FR-01.1 - Đăng ký tài khoản cục bộ
Mô tả: Guest tạo tài khoản bằng form đăng ký.

Input:
- Bắt buộc: `name`, `email`, `password`, `confirmPassword`.
- (Theo contract API) Có thể hỗ trợ mở rộng: `phoneNumber`, `address`, `dateOfBirth`, `gender`.

Xử lý:
1. Validate định dạng dữ liệu ở frontend.
2. Gọi `POST /users/register`.
3. Nếu thành công, hiển thị thông báo và chuyển sang trang đăng nhập.

Output:
- Thành công: tài khoản được tạo, user quay về `signin`.
- Thất bại: hiển thị lỗi từ API.

### FR-01.2 - Đăng nhập tài khoản cục bộ
Mô tả: Guest đăng nhập bằng email/password.

Input:
- `email`, `password`.

Xử lý:
1. Validate form.
2. Gọi `POST /users/login`.
3. Nhận thông tin user, backend set cookie phiên.
4. Cập nhật state auth trong Redux.
5. Điều hướng về trang chủ sau login thành công.

Output:
- Thành công: user ở trạng thái đăng nhập.
- Thất bại: hiển thị lỗi xác thực.

### FR-01.3 - Đăng nhập OAuth (Google/Facebook)
Mô tả: Guest chọn đăng nhập qua nhà cung cấp OAuth.

Input:
- Hành động click `Sign in with Google` hoặc `Sign in with Facebook`.

Xử lý:
1. FE redirect sang:
	 - `GET /users/auth/google`
	 - `GET /users/auth/facebook`
2. Sau callback backend:
	 - Thành công: redirect về trang `auth/success`.
	 - Thất bại: redirect về trang `auth/failure`.
3. Tại `auth/success`:
	 - Đồng bộ giỏ hàng guest (nếu có).
	 - Fetch profile.
	 - Redirect về `my-account`.

Output:
- Thành công: user được xác thực và vào hệ thống.
- Thất bại: hiển thị lý do và cung cấp hành động quay lại đăng nhập.

### FR-01.4 - Đăng xuất
Mô tả: User chủ động kết thúc phiên đăng nhập hiện tại.

Input:
- Hành động click logout từ Header hoặc My Account.

Xử lý:
1. Gọi `POST /users/logout`.
2. Xóa state xác thực phía client.
3. Điều hướng về trang chủ hoặc trang đăng nhập tùy ngữ cảnh.

Output:
- Thành công: user trở về trạng thái guest.
- Thất bại: hiển thị thông báo lỗi.

### FR-01.5 - Tự động refresh token
Mô tả: Hệ thống tự làm mới access token khi API trả về mã hết hạn.

Xử lý:
1. Nếu API trả `410`, interceptor gọi `POST /users/refresh-token`.
2. Nếu refresh thành công, retry request ban đầu.
3. Nếu refresh thất bại hoặc API trả `401`, thực hiện logout bắt buộc.

Output:
- Giảm tình trạng đăng xuất đột ngột khi access token hết hạn.

## 8. Luồng chính

### Luồng LF-01: Đăng nhập cục bộ thành công
1. Guest mở trang `signin`.
2. Nhập email/password hợp lệ.
3. Bấm `Sign in`.
4. API trả thành công + set cookie.
5. FE cập nhật state và chuyển trang.

### Luồng LF-02: Đăng nhập OAuth thành công
1. Guest bấm `Sign in with Google/Facebook`.
2. Hoàn tất xác thực tại provider.
3. Backend callback và redirect `auth/success`.
4. FE đồng bộ guest cart, fetch profile.
5. FE redirect `my-account`.

### Luồng LF-03: Đăng xuất
1. User bấm logout.
2. FE gọi API logout.
3. FE clear state và điều hướng.

## 9. Luồng thay thế và ngoại lệ

### EX-01: Sai thông tin đăng nhập
- Điều kiện: email/password không đúng.
- Kết quả: API trả lỗi, FE hiển thị thông báo thất bại.

### EX-02: OAuth bị từ chối
- Điều kiện: user từ chối quyền hoặc provider lỗi.
- Kết quả: redirect `auth/failure`, hiển thị nguyên nhân.

### EX-03: Token hết hạn
- Điều kiện: request bất kỳ nhận `410`.
- Kết quả: tự refresh token và retry.

### EX-04: Refresh thất bại
- Điều kiện: refresh token không hợp lệ/hết hạn.
- Kết quả: FE logout bắt buộc, redirect `signin`.

## 10. Business Rules
- `BR-01`: Email phải đúng định dạng.
- `BR-02`: Password đăng ký tối thiểu 8 ký tự, có chữ hoa/chữ thường/số (theo API docs).
- `BR-03`: `confirmPassword` phải trùng `password`.
- `BR-04`: Tài khoản local mới có thể ở trạng thái chưa xác minh email, login phụ thuộc chính sách backend.
- `BR-05`: Cookie phiên do backend quản lý, FE không lưu token vào localStorage.
- `BR-06`: Khi nhận `401` từ API, hệ thống logout và chặn truy cập tài nguyên cần auth.
- `BR-07`: Khi nhận `410`, hệ thống bắt buộc thử refresh trước khi fail request.

## 11. Mapping API
| Chức năng | Method | Endpoint |
|---|---|---|
| Đăng ký | `POST` | `/users/register` |
| Đăng nhập | `POST` | `/users/login` |
| Đăng xuất | `POST` | `/users/logout` |
| Refresh token | `POST` | `/users/refresh-token` |
| OAuth Google | `GET` | `/users/auth/google` |
| OAuth Facebook | `GET` | `/users/auth/facebook` |

## 12. Mapping UI/Route
| Màn hình | Route | Mục đích |
|---|---|---|
| Sign In | `/signin` | Đăng nhập cục bộ/OAuth |
| Sign Up | `/signup` | Đăng ký tài khoản |
| OAuth Success | `/auth/success` | Xử lý login OAuth thành công |
| OAuth Failure | `/auth/failure` | Xử lý login OAuth thất bại |

## 13. Yêu cầu dữ liệu và trạng thái
- Redux auth state tối thiểu:
	- `user`
	- `isAuthenticated`
	- `loading`
	- `error`
	- `initialized`
- Các trạng thái liên quan phải được reset đúng khi logout.

## 14. Tiêu chí chấp nhận (Acceptance Criteria)

### AC-01 - Đăng ký thành công
- Given guest ở trang đăng ký
- When nhập dữ liệu hợp lệ và submit
- Then hệ thống tạo tài khoản thành công và chuyển đến trang đăng nhập

### AC-02 - Đăng nhập cục bộ thành công
- Given guest có tài khoản hợp lệ
- When đăng nhập đúng email/password
- Then hệ thống xác thực thành công và user ở trạng thái logged-in

### AC-03 - Đăng nhập OAuth thành công
- Given guest chọn Google/Facebook login
- When xác thực thành công ở provider
- Then hệ thống chuyển về `auth/success`, fetch profile và vào `my-account`

### AC-04 - Đăng xuất thành công
- Given user đã đăng nhập
- When bấm logout
- Then user về trạng thái guest và không còn truy cập tài nguyên cần auth

### AC-05 - Refresh token tự động
- Given user có refresh token hợp lệ
- When access token hết hạn (`410`)
- Then hệ thống tự refresh và retry request ban đầu

### AC-06 - Refresh thất bại
- Given refresh token không hợp lệ
- When hệ thống refresh token thất bại
- Then hệ thống logout bắt buộc và chuyển user sang `signin`

## 15. Ràng buộc triển khai hiện tại
- Form signup hiện đang thu thập 4 trường chính (`name`, `email`, `password`, `confirmPassword`).
- Optional fields trong contract (`phoneNumber`, `address`, `dateOfBirth`, `gender`) chưa hiển thị ở UI đăng ký hiện tại.
- Ngôn ngữ hiển thị thông báo trên một số màn hình auth còn mixed EN/VI.

## 16. Traceability (Code Reference)
- API layer: `src/apis/axiosInstance.ts`, `src/apis/endpoints.ts`
- Service: `src/services/auth.service.ts`
- State: `src/redux/slices/authSlice.ts`
- UI Signin/Signup: `src/components/Auth/Signin/index.tsx`, `src/components/Auth/Signup/index.tsx`
- OAuth callback pages: `src/app/(site)/(pages)/auth/success/page.tsx`, `src/app/(site)/(pages)/auth/failure/page.tsx`
