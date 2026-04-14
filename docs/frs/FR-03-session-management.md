# FRS - FR-03: Quản lý phiên đăng nhập đa thiết bị

## 1. Thông tin chức năng
- Mã chức năng: `FR-03`
- Tên chức năng: `Quản lý phiên đăng nhập`
- Module: `Session Management`
- Mức ưu tiên: `Should Have`
- Phiên bản tài liệu: `v1.0`
- Ngày cập nhật: `2026-04-13`
- Trạng thái: `Draft`

## 2. Mục tiêu nghiệp vụ
Cho phép người dùng theo dõi các thiết bị đang đăng nhập tài khoản của mình, đồng thời thu hồi từ xa các phiên không mong muốn để tăng an toàn bảo mật.

## 3. Phạm vi
### 3.1 In Scope
- Hiển thị danh sách các phiên đăng nhập đang hoạt động.
- Hiển thị thông tin phiên: thiết bị, IP, thời điểm đăng nhập, thời điểm hết hạn.
- Phân biệt phiên hiện tại và phiên thiết bị khác.
- Thu hồi phiên của thiết bị khác theo `sessionId`.
- Làm mới danh sách phiên theo thao tác người dùng.

### 3.2 Out of Scope
- Đăng nhập/đăng xuất tài khoản (`FR-01`).
- Xác minh email và khôi phục mật khẩu (`FR-02`).
- Quản lý hồ sơ cá nhân (cập nhật profile/avatar/đổi mật khẩu).
- Quản lý phiên theo thời gian thực (websocket push).

## 4. Tác nhân
- `Authenticated User`: Người dùng đã đăng nhập.
- `Auth API`: Backend cung cấp danh sách phiên và xử lý thu hồi.
- `Session Store`: Lưu trữ phiên ở backend.

## 5. Phụ thuộc
- Endpoint phiên hoạt động:
  - `GET /users/my-sessions`
  - `POST /users/revoke-my-session`
- Cơ chế xác thực cookie (`accessToken`, `refreshToken`) đang hoạt động.
- Interceptor xử lý lỗi auth (`401`, `410`) ở frontend.
- Trang `my-account` khả dụng và người dùng đã đăng nhập.

## 6. Tiền điều kiện và hậu điều kiện
### 6.1 Tiền điều kiện
- Người dùng đã đăng nhập hợp lệ.
- Người dùng truy cập tab `Active Sessions` trong trang `my-account`.

### 6.2 Hậu điều kiện
- Sau khi tải danh sách thành công:
  - Người dùng thấy đầy đủ các phiên đang active của chính mình.
- Sau khi thu hồi phiên thành công:
  - Phiên mục tiêu bị đánh dấu thu hồi tại backend.
  - Danh sách frontend được tải lại để phản ánh trạng thái mới.

## 7. Yêu cầu chức năng chi tiết

### FR-03.1 - Xem danh sách phiên đăng nhập
Mô tả: Hệ thống hiển thị toàn bộ phiên đăng nhập đang hoạt động của người dùng.

Input:
- Không cần body; xác thực bằng cookie phiên hiện tại.

Xử lý:
1. Khi mở tab `Active Sessions`, FE gọi `GET /users/my-sessions`.
2. FE nhận danh sách `sessions` và hiển thị từng phiên.
3. Mỗi phiên hiển thị các trường chính:
   - `sessionId`
   - `deviceInfo`
   - `ipAddress`
   - `createdAt`
   - `expiresAt`
   - `isCurrent`

Output:
- Thành công: danh sách phiên hiển thị đầy đủ.
- Không có dữ liệu: hiển thị trạng thái rỗng.

### FR-03.2 - Làm mới danh sách phiên
Mô tả: Người dùng chủ động đồng bộ lại trạng thái phiên mới nhất.

Input:
- Hành động click nút `Làm mới`.

Xử lý:
1. FE bật trạng thái `refreshing`.
2. FE gọi lại `GET /users/my-sessions`.
3. FE cập nhật danh sách phiên sau khi có kết quả.

Output:
- Thành công: danh sách được cập nhật theo backend.
- Thất bại: hiển thị lỗi thông qua interceptor.

### FR-03.3 - Thu hồi phiên thiết bị khác
Mô tả: Người dùng có thể logout từ xa một thiết bị không phải thiết bị hiện tại.

Input:
- `sessionId` của phiên cần thu hồi.

Xử lý:
1. User click `Logout` tại phiên mục tiêu.
2. FE hiển thị modal xác nhận thu hồi.
3. Khi xác nhận, FE gọi `POST /users/revoke-my-session` với `{ sessionId }`.
4. Nếu thành công, FE hiển thị thông báo và tải lại danh sách.

Output:
- Thành công: phiên đã thu hồi không còn trong danh sách active.
- Thất bại: hiển thị lỗi từ API.

### FR-03.4 - Bảo vệ phiên hiện tại
Mô tả: Không cho phép người dùng tự thu hồi phiên đang dùng.

Xử lý:
1. Phiên có `isCurrent = true` được gắn nhãn `Current Device`.
2. FE không hiển thị nút `Logout` trên phiên hiện tại.
3. Nếu backend vẫn nhận request thu hồi current session, trả lỗi theo policy backend.

Output:
- Giảm rủi ro tự logout ngoài ý muốn.

### FR-03.5 - Trạng thái và khả dụng giao diện
Mô tả: Hệ thống cần phản hồi rõ ràng theo trạng thái tải dữ liệu.

Yêu cầu:
- Hiển thị loading spinner khi tải danh sách lần đầu.
- Nút `Làm mới` có trạng thái disable khi đang refresh.
- Modal xác nhận phải đóng sau khi thao tác kết thúc.
- Hiển thị thông tin bảo mật hướng dẫn người dùng xử lý thiết bị lạ.

## 8. Luồng chính

### Luồng LF-01: Mở tab Active Sessions
1. User vào trang `my-account`.
2. Chọn tab `Active Sessions`.
3. FE gọi API lấy danh sách phiên.
4. FE hiển thị danh sách phiên và đánh dấu thiết bị hiện tại.

### Luồng LF-02: Thu hồi phiên khác thiết bị
1. User chọn một phiên không phải current.
2. User bấm `Logout`.
3. FE mở modal xác nhận.
4. User xác nhận thu hồi.
5. FE gọi API revoke và tải lại danh sách.

### Luồng LF-03: Làm mới danh sách phiên
1. User bấm `Làm mới`.
2. FE gọi lại API danh sách phiên.
3. FE cập nhật dữ liệu mới nhất.

## 9. Luồng thay thế và ngoại lệ

### EX-01: Chưa đăng nhập hoặc token không hợp lệ
- Điều kiện: API trả `401`.
- Kết quả: interceptor xử lý logout và điều hướng về trang đăng nhập theo cấu hình.

### EX-02: Phiên cần thu hồi không tồn tại
- Điều kiện: API revoke trả `404`.
- Kết quả: FE hiển thị thông báo không tìm thấy phiên.

### EX-03: Không đủ quyền thu hồi phiên
- Điều kiện: API revoke trả `403`.
- Kết quả: FE hiển thị thông báo không có quyền thao tác.

### EX-04: Thu hồi phiên hiện tại
- Điều kiện: Request nhắm vào phiên `isCurrent`.
- Kết quả: FE chặn ở UI; backend có thể trả lỗi nếu request vẫn được gửi.

### EX-05: Lỗi mạng hoặc server
- Điều kiện: Timeout, lỗi `5xx`, hoặc mất kết nối.
- Kết quả: interceptor hiển thị toast lỗi và user có thể thử lại.

## 10. Business Rules
- `BR-01`: Chỉ user đã đăng nhập mới truy cập chức năng quản lý phiên.
- `BR-02`: User chỉ xem được sessions của chính mình.
- `BR-03`: User chỉ thu hồi được sessions của chính mình.
- `BR-04`: Không cho phép thu hồi session hiện tại từ chức năng này (dùng logout chuẩn).
- `BR-05`: Sau thu hồi thành công, thiết bị mục tiêu có thể bị logout trong vòng tối đa 5 phút theo cơ chế token backend.
- `BR-06`: Danh sách phiên phải được cập nhật lại sau khi thu hồi thành công.
- `BR-07`: Mỗi thao tác thu hồi bắt buộc có xác nhận từ người dùng.
- `BR-08`: Khi API lỗi, hệ thống hiển thị thông báo lỗi thống nhất qua interceptor.

## 11. Mapping API
| Chức năng | Method | Endpoint |
|---|---|---|
| Xem phiên đăng nhập hiện tại | `GET` | `/users/my-sessions` |
| Thu hồi phiên theo sessionId | `POST` | `/users/revoke-my-session` |

## 12. Mapping UI/Route
| Màn hình | Route | Mục đích |
|---|---|---|
| My Account | `/my-account` | Màn hình tài khoản tổng hợp |
| Active Sessions Tab | `/my-account?tab=sessions` | Quản lý phiên đăng nhập đa thiết bị |

## 13. Yêu cầu dữ liệu và trạng thái
- Dữ liệu phiên (`SessionInfo`):
  - `sessionId`
  - `deviceInfo`
  - `ipAddress`
  - `createdAt`
  - `expiresAt`
  - `isActive`
  - `isCurrent`
- Dữ liệu revoke request:
  - `sessionId`
- Trạng thái UI tối thiểu:
  - `loading` (tải lần đầu)
  - `refreshing` (làm mới)
  - `showRevokeConfirm` + `sessionToRevoke` (xác nhận thao tác)

## 14. Tiêu chí chấp nhận (Acceptance Criteria)

### AC-01 - Tải danh sách phiên thành công
- Given user đã đăng nhập và mở tab `Active Sessions`
- When hệ thống gọi API `my-sessions` thành công
- Then danh sách phiên hiển thị đầy đủ thông tin thiết bị/IP/thời gian

### AC-02 - Phân biệt thiết bị hiện tại
- Given danh sách phiên có session hiện tại
- When render danh sách
- Then session hiện tại có nhãn `Current Device` và không có nút `Logout`

### AC-03 - Thu hồi phiên khác thiết bị thành công
- Given user chọn một session không phải current session
- When xác nhận thu hồi
- Then hệ thống gọi API revoke thành công và danh sách được refresh

### AC-04 - Làm mới danh sách thủ công
- Given user đang ở tab `Active Sessions`
- When bấm `Làm mới`
- Then hệ thống gọi lại API và cập nhật dữ liệu mới nhất

### AC-05 - Xử lý lỗi revoke session
- Given request revoke trả lỗi `404` hoặc `403`
- When thao tác thu hồi hoàn tất với lỗi
- Then hệ thống hiển thị thông báo lỗi tương ứng và giữ trạng thái danh sách hiện có

### AC-06 - Truy cập trái phép
- Given token hết hạn hoặc user chưa đăng nhập
- When gọi API session nhận `401`
- Then hệ thống xử lý logout theo interceptor và chuyển user về luồng đăng nhập

## 15. Ràng buộc triển khai hiện tại
- Chức năng session hiện nằm trong tab của `my-account`, không có trang độc lập.
- Danh sách phiên chưa có phân trang/search/filter.
- Tên thiết bị hiển thị theo rule parse đơn giản từ `deviceInfo` (Chrome/Safari/Firefox/Edge/Web Browser).
- Trạng thái logout thiết bị bị revoke có độ trễ backend (có thể tới 5 phút).
- Thông điệp hiển thị còn mixed EN/VI ở một số nhãn.

## 16. Traceability (Code Reference)
- API layer: `src/apis/endpoints.ts`, `src/apis/axiosInstance.ts`
- Service: `src/services/user.service.ts`
- State (thunks session): `src/redux/slices/authSlice.ts`
- Types: `src/types/auth.type.ts`
- UI Session tab: `src/components/MyAccount/Sessions.tsx`
- Container account tabs: `src/components/MyAccount/index.tsx`
- Route page: `src/app/(site)/(pages)/my-account/page.tsx`
- API contract docs:
  - `docs/CLIENT_AUTH_API_DOCUMENTATION.md`
  - `docs/client_user_api_doc.md`