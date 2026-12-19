/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
// Full Vietnamese / Japanese / English translation catalog for Co-working Partner
// and the integrated Mesh Avatar Studio camera/effects controls.

import type { LiveExpression } from 'mesh-avatar';
import type { FocusId } from './voices.js';

export type AppLanguage = 'vi' | 'ja' | 'en';

export const LANGUAGES: ReadonlyArray<{ id: AppLanguage; label: string; short: string }> = [
  { id: 'vi', label: 'Tiếng Việt', short: 'VI' },
  { id: 'ja', label: '日本語', short: 'JA' },
  { id: 'en', label: 'English', short: 'EN' },
];

export const DEFAULT_LANGUAGE: AppLanguage = 'vi';
const STORAGE_KEY = 'coworking-language';

export function loadLanguage(): AppLanguage {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'vi' || saved === 'ja' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors.
  }
  const htmlLang = document.documentElement.lang.split('-')[0];
  if (htmlLang === 'ja' || htmlLang === 'en' || htmlLang === 'vi') return htmlLang;
  return DEFAULT_LANGUAGE;
}

export function saveLanguage(lang: AppLanguage): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors.
  }
  document.documentElement.lang = lang;
}

export interface TranslationCatalog {
  appName: string;
  setupAria: string;
  liveAria: string;
  postAria: string;
  subtitleLine1: string;
  subtitleLine2: string;
  languages: string;
  addApiKey: string;
  apiKey: string;
  changeApiKey: string;
  workspaceFocus: string;
  focusLabels: Record<FocusId, string>;
  groundSearch: string;
  searchOn: string;
  shareScreen: string;
  chooseScreen: string;
  shareMicOnly: string;
  selectScreenStep: string;
  allowMicStep: string;
  starting: string;
  screenShareDesktopOnly: string;
  noScreenShared: string;
  micBlockedBanner: string;
  disclaimer: string;
  takeawaysCaption: string;
  recapBadge: string;
  sessionRecap: string;
  copyTakeaways: string;
  copied: string;
  savedSnapshots: string;
  noSnapshots: string;
  sources: string;
  noSearches: string;
  takeaways: string;
  generatingTakeaways: string;
  noTakeaways: string;
  newSession: string;
  downloadNotes: string;
  downloadImage: string;
  close: string;
  snapshotCount: (n: number) => string;
  durationLessThanMin: string;
  durationMinutes: (n: number) => string;
  you: string;
  gemini: string;
  ready: string;
  disconnected: string;
  captionsPlaceholder: string;
  mute: string;
  unmute: string;
  switchWindow: string;
  saveSnapshot: string;
  savedToRecap: (n: number) => string;
  saveSnapshotCount: (n: number) => string;
  saveSnapshotTitle: string;
  popOut: string;
  end: string;
  pipPlaceholder: string;
  bringBack: string;
  reconnect: string;
  connectionLostDefault: string;
  audioPausedDisconnected: string;
  showAvatar: string;
  hideAvatar: string;
  // Key modal
  keyConnected: string;
  keyMissing: string;
  keyModalTitleConnected: string;
  keyModalTitleMissing: string;
  keyModalClose: string;
  keyModalSelect: string;
  keyModalFallbackHint: string;
  keyModalFreeTierHint: string;
  keyModalCopyPrefix: string;
  keyModalCopyKey: string;
  keyModalCopyBilling: string;
  keyModalCopyAndAccess: string;
  keyModalCopyLive: string;
  keyModalCopyLiveDesc: string;
  keyModalCopyAnd: string;
  keyModalCopyRecapDesc: string;
  // Avatar Studio
  avatarTitle: string;
  avatarSample: string;
  avatarLoading: string;
  avatarReady: string;
  avatarOpenFile: string;
  avatarUseSample: string;
  avatarDropHint: string;
  avatarDropHere: string;
  avatarLoadError: string;
  inochiLoadError: string;
  vrmLoadError: string;
  avatarTooLarge: string;
  avatarCredit: string;
  avatarTerms: string;
  avatarPrivacy: string;
  camera: string;
  cameraDevice: string;
  defaultDevice: string;
  startCamera: string;
  stopCamera: string;
  calibrate: string;
  calibrated: string;
  calibrateHint: string;
  bodyTracking: string;
  bodyTrackingHint: string;
  mirror: string;
  sensitivity: string;
  smoothing: string;
  cameraPreview: string;
  cameraStates: {
    stopped: string;
    starting: string;
    running: string;
    tracking: string;
    lost: string;
    cameraBlocked: string;
    cameraUnavailable: string;
    modelError: string;
  };
  backgroundStopped: string;
  backgroundSlow: string;
  background: string;
  bgNone: string;
  bgStudio: string;
  bgGreen: string;
  bgBlue: string;
  bgCustom: string;
  framing: string;
  fitContain: string;
  fitCover: string;
  expression: string;
  expressionHint: string;
  expressions: Record<LiveExpression, string>;
  lightingTitle: string;
  lightingEnabled: string;
  lightingHeight: string;
  lightingReach: string;
  lightingIntensity: string;
  lightingAmbient: string;
  lightingColor: string;
  lightingAmbientColor: string;
  lightingMode: string;
  lightingSoft: string;
  lightingCel: string;
  lightingStrength: string;
  lightingSoftness: string;
  lightingSpecular: string;
  lightingRim: string;
  lightingDetail: string;
  lightingShadow: string;
  lightingReset: string;
  lightingHandle: string;
  lightingHint: string;
  lightingOn: string;
  micTest: string;
  micTestStop: string;
  micTestHint: string;
  micGain: string;
  effectsToggle: string;
  // Dual avatars & free AI (no API key)
  youAvatarTitle: string;
  partnerAvatarTitle: string;
  partnerName: string;
  partnerQipao: string;
  partnerClassic: string;
  freeAiBadge: string;
  noKeyNeeded: string;
  voiceReply: string;
  voiceOn: string;
  startSession: string;
  messagePlaceholder: string;
  send: string;
  listening: string;
  thinking: string;
  speaking: string;
  replay: string;
  stopSpeaking: string;
  rateLimitHint: (sec: number) => string;
  freeAiErrorHint: string;
  speechUnsupported: string;
  micStartHint: string;
  micStopHint: string;
  partnerAka: string;
  partnerMidori: string;
  partnerLeafBoy: string;
  partnerMale: string;
  partnerCreditAka: string;
  partnerCreditMidori: string;
  partnerCreditLeafBoy: string;
  partnerCreditMale: string;
  turnOffAvatar: string;
  turnOnAvatar: string;
  avatarOffLabel: string;
}

const vi: TranslationCatalog = {
  appName: 'Co-working partner',
  setupAria: 'Thiết lập phiên làm việc',
  liveAria: 'Phiên làm việc trực tiếp',
  postAria: 'Tóm tắt phiên làm việc',
  subtitleLine1: 'Chia sẻ màn hình để nhận phản hồi giọng nói trực tiếp,',
  subtitleLine2: 'kết hợp avatar theo dõi camera và bản tóm tắt cuối phiên.',
  languages: 'Ngôn ngữ',
  addApiKey: 'Thêm API key',
  apiKey: 'API key',
  changeApiKey: 'Đổi API key',
  workspaceFocus: 'Chế độ làm việc',
  focusLabels: {
    design: 'Thiết kế',
    slides: 'Slide',
    brainstorm: 'Ý tưởng',
  },
  groundSearch: 'Tra cứu Google Search',
  searchOn: 'Tìm kiếm bật',
  shareScreen: 'Chia sẻ màn hình',
  chooseScreen: 'Chọn màn hình',
  shareMicOnly: 'Chỉ dùng micro',
  selectScreenStep: 'Đang chọn màn hình…',
  allowMicStep: 'Cho phép micro…',
  starting: 'Đang bắt đầu…',
  screenShareDesktopOnly: 'Chia sẻ màn hình cần trình duyệt máy tính.',
  noScreenShared: 'Chưa chia sẻ màn hình.',
  micBlockedBanner: 'Micro đang bị chặn. Hãy cho phép trong trình duyệt rồi thử lại.',
  disclaimer: 'Không chia sẻ thông tin cá nhân hoặc dữ liệu nhạy cảm.',
  takeawaysCaption: 'Bản tóm tắt phiên được tạo bởi',
  recapBadge: 'Xử lý bởi',
  sessionRecap: 'Tóm tắt phiên',
  copyTakeaways: 'Sao chép ghi chú',
  copied: 'Đã sao chép',
  savedSnapshots: 'Ảnh chụp đã lưu',
  noSnapshots: 'Chưa có ảnh chụp màn hình nào trong phiên này.',
  sources: 'Nguồn tham khảo',
  noSearches: 'Chưa có tìm kiếm nào trong phiên này.',
  takeaways: 'Điểm chính',
  generatingTakeaways: 'Đang tạo bản tóm tắt với',
  noTakeaways: 'Chưa ghi nhận điểm chính nào trong phiên này.',
  newSession: 'Phiên mới',
  downloadNotes: 'Tải ghi chú (.md)',
  downloadImage: 'Tải ảnh',
  close: 'Đóng',
  snapshotCount: (n) => `${n} ảnh chụp`,
  durationLessThanMin: '< 1 phút',
  durationMinutes: (n) => `${n} phút`,
  you: 'Bạn',
  gemini: 'Miko (AI)',
  ready: 'Sẵn sàng',
  disconnected: 'Mất kết nối',
  captionsPlaceholder: 'Phụ đề sẽ hiển thị tại đây.',
  mute: 'Tắt mic',
  unmute: 'Bật mic',
  switchWindow: 'Đổi cửa sổ',
  saveSnapshot: 'Lưu ảnh chụp',
  savedToRecap: (n) => `Đã lưu vào tóm tắt (${n})`,
  saveSnapshotCount: (n) => `Lưu ảnh chụp (${n})`,
  saveSnapshotTitle: 'Lưu ảnh chụp màn hình kèm phụ đề vào bản tóm tắt phiên',
  popOut: 'Cửa sổ nổi',
  end: 'Kết thúc',
  pipPlaceholder: 'Phiên đang mở ở cửa sổ nổi.',
  bringBack: 'Đưa lại vào trang',
  reconnect: 'Kết nối lại',
  connectionLostDefault: 'Mất kết nối. Bản ghi của bạn đã được lưu.',
  audioPausedDisconnected: 'Âm thanh tạm dừng khi mất kết nối.',
  showAvatar: 'Hiện avatar',
  hideAvatar: 'Ẩn avatar',
  keyConnected: 'Đã kết nối API key',
  keyMissing: 'Chưa thêm API key',
  keyModalTitleConnected: 'Gemini API key',
  keyModalTitleMissing: 'Liên kết Gemini API key',
  keyModalClose: 'Đóng hộp thoại API key',
  keyModalSelect: 'Chọn API key',
  keyModalFallbackHint: 'Bộ chọn key tích hợp mở khi chạy trong AI Studio. Ở ngoài AI Studio, hãy đặt GEMINI_API_KEY trong Settings → Secrets hoặc tạo key trong',
  keyModalFreeTierHint: 'Các API key miễn phí chưa bật thanh toán hoặc chưa có quyền Gemini Live sẽ không thể bắt đầu phiên.',
  keyModalCopyPrefix: 'Sử dụng',
  keyModalCopyKey: 'Gemini API key',
  keyModalCopyBilling: 'đã bật thanh toán',
  keyModalCopyAndAccess: 'từ dự án Google Cloud và có quyền truy cập',
  keyModalCopyLive: 'Gemini Live',
  keyModalCopyLiveDesc: '(giọng nói & thị giác màn hình thời gian thực)',
  keyModalCopyAnd: 'và',
  keyModalCopyRecapDesc: '(tóm tắt phiên).',
  avatarTitle: 'Nhân vật & Camera',
  avatarSample: 'Miko (mẫu)',
  avatarLoading: 'Đang tải avatar…',
  avatarReady: 'Sẵn sàng',
  avatarOpenFile: '.vrm / .inx / .mavatar',
  avatarUseSample: 'Dùng Miko mẫu',
  avatarDropHint: 'Kéo thả tệp .vrm, .inx hoặc .mavatar vào khung này để thay nhân vật.',
  avatarDropHere: 'Thả tệp .vrm / .inx / .mavatar để mở',
  avatarLoadError: 'Không thể mở tệp này. Hãy chọn tệp .mavatar hợp lệ.',
  inochiLoadError: 'Không thể tải avatar Inochi2D (.inx). Hãy kiểm tra WebGL2 hoặc đổi sang Miko (.mavatar).',
  vrmLoadError: 'Không thể tải avatar VRM (.vrm). Hãy kiểm tra tệp .vrm hoặc đổi sang avatar khác.',
  avatarTooLarge: 'Tệp lớn hơn giới hạn 128 MiB.',
  avatarCredit: 'Miko © Yuki Shindo (AITuber OnAir).',
  avatarTerms: 'Hướng dẫn sử dụng',
  avatarPrivacy: 'Camera và nhận diện khuôn mặt chạy hoàn toàn trên trình duyệt.',
  camera: 'Camera',
  cameraDevice: 'Thiết bị camera',
  defaultDevice: 'Thiết bị mặc định',
  startCamera: 'Mở camera',
  stopCamera: 'Tắt camera',
  calibrate: 'Căn chỉnh góc mặt',
  calibrated: 'Đã lưu tư thế chuẩn',
  calibrateHint: 'Nhìn thẳng camera với mắt thư giãn và khép miệng rồi bấm Căn chỉnh.',
  bodyTracking: 'Theo dõi thân người (thử nghiệm)',
  bodyTrackingHint: 'Theo dõi vai, hông và cánh tay khi nhìn thấy rõ.',
  mirror: 'Lật gương',
  sensitivity: 'Độ nhạy',
  smoothing: 'Độ mượt',
  cameraPreview: 'Hiện xem trước camera',
  cameraStates: {
    stopped: 'Camera đang tắt',
    starting: 'Đang mở camera & mô hình…',
    running: 'Camera sẵn sàng',
    tracking: 'Đang theo dõi khuôn mặt',
    lost: 'Chưa thấy khuôn mặt · về trạng thái nghỉ',
    cameraBlocked: 'Quyền camera bị chặn. Hãy cho phép trong trình duyệt.',
    cameraUnavailable: 'Không tìm thấy camera hoặc đang được ứng dụng khác sử dụng.',
    modelError: 'Không thể khởi chạy theo dõi khuôn mặt (kiểm tra WebGL).',
  },
  backgroundStopped: 'Theo dõi tạm dừng khi tab bị ẩn. Hãy đưa cửa sổ này lên trước.',
  backgroundSlow: 'Theo dõi chậm khi tab bị ẩn.',
  background: 'Nền',
  bgNone: 'Trong suốt',
  bgStudio: 'Xanh rừng studio',
  bgGreen: 'Xanh lá (Chroma)',
  bgBlue: 'Xanh dương (Chroma)',
  bgCustom: 'Màu tùy chỉnh',
  framing: 'Khung hình',
  fitContain: 'Toàn bộ avatar',
  fitCover: 'Lấp đầy khung',
  expression: 'Biểu cảm',
  expressionHint: 'Phím 1–8 đổi biểu cảm nhanh (1 về bình thường).',
  expressions: {
    neutral: 'Bình thường',
    smile: 'Mỉm cười',
    shy: 'Ngại ngùng',
    surprise: 'Ngạc nhiên',
    halfLidded: 'Lờ đờ',
    angry: 'Giận dỗi',
    sad: 'Buồn',
    wink: 'Nháy mắt',
  },
  lightingTitle: 'Ánh sáng & Đổ bóng',
  lightingEnabled: 'Bật hiệu ứng ánh sáng',
  lightingHeight: 'Độ cao đèn',
  lightingReach: 'Độ tỏa sáng',
  lightingIntensity: 'Cường độ sáng',
  lightingAmbient: 'Ánh sáng môi trường',
  lightingColor: 'Màu đèn',
  lightingAmbientColor: 'Màu môi trường',
  lightingMode: 'Kiểu đổ bóng',
  lightingSoft: 'Mềm mại',
  lightingCel: 'Hoạt hình (Cel)',
  lightingStrength: 'Độ đậm bóng',
  lightingSoftness: 'Độ mịn bóng',
  lightingSpecular: 'Độ bóng',
  lightingRim: 'Ánh sáng viền',
  lightingDetail: 'Độ nổi nét',
  lightingShadow: 'Đổ bóng nền',
  lightingReset: 'Đặt lại ánh sáng',
  lightingHandle: 'Vị trí nguồn sáng',
  lightingHint: 'Kéo biểu tượng mặt trời trên khung avatar để đổi hướng sáng.',
  lightingOn: 'BẬT',
  micTest: 'Thử nhép môi (Mic)',
  micTestStop: 'Dừng thử mic',
  micTestHint: 'Chế độ thử khẩu hình cục bộ bằng micro khi chưa bắt đầu phiên.',
  micGain: 'Độ khuếch đại mic',
  effectsToggle: 'Hiệu ứng & ánh sáng',
  youAvatarTitle: 'Bạn (Camera)',
  partnerAvatarTitle: 'Người đối thoại (AI)',
  partnerName: 'Aka',
  partnerQipao: 'Aka (Inochi2D)',
  partnerClassic: 'Miko (.mavatar)',
  freeAiBadge: 'AI miễn phí · Không cần key',
  noKeyNeeded: 'Dùng AI miễn phí từ AITuber OnAir (Gemini Nano / Pollinations), không cần API key.',
  voiceReply: 'Đọc câu trả lời',
  voiceOn: 'Giọng đọc bật',
  startSession: 'Bắt đầu trò chuyện',
  messagePlaceholder: 'Nhập tin nhắn hoặc nói qua micro…',
  send: 'Gửi',
  listening: 'Đang nghe…',
  thinking: 'Đang nghĩ…',
  speaking: 'Đang nói…',
  replay: 'Nghe lại',
  stopSpeaking: 'Dừng đọc',
  rateLimitHint: (sec) => `AI miễn phí đang giới hạn tốc độ. Vui lòng đợi khoảng ${sec} giây rồi gửi lại.`,
  freeAiErrorHint: 'Không kết nối được AI miễn phí lúc này. Hãy thử gửi lại sau ít giây.',
  speechUnsupported: 'Trình duyệt này chưa hỗ trợ nhận diện giọng nói tự động. Bạn vẫn có thể gõ tin nhắn.',
  micStartHint: 'Bật nhận diện giọng nói',
  micStopHint: 'Tạm dừng micro',
  partnerAka: 'Aka (Inochi2D)',
  partnerMidori: 'Midori (Inochi2D)',
  partnerLeafBoy: 'Leaf Boy (Nam · VRM)',
  partnerMale: 'Nam VRoid (VRM)',
  partnerCreditAka: 'Aka © seagetch (CC BY 4.0 · Inochi2D).',
  partnerCreditMidori: 'Midori © seagetch (CC BY 4.0 · Inochi2D).',
  partnerCreditLeafBoy: 'Leaf Boy © Polygonal Mind (CC0 · VRM).',
  partnerCreditMale: 'VRoid HairSample Male © Pixiv Inc. (CC0 · VRM).',
  turnOffAvatar: 'Tắt avatar',
  turnOnAvatar: 'Bật avatar',
  avatarOffLabel: 'Avatar đang tắt',
};

const ja: TranslationCatalog = {
  appName: 'Co-working partner',
  setupAria: 'セッション設定',
  liveAria: 'ライブセッション',
  postAria: 'セッションのまとめ',
  subtitleLine1: '画面を共有しながらリアルタイムで音声フィードバック。',
  subtitleLine2: 'カメラ連動アバターとセッション後のまとめ付き。',
  languages: '言語',
  addApiKey: 'APIキーを追加',
  apiKey: 'APIキー',
  changeApiKey: 'APIキーを変更',
  workspaceFocus: '作業フォーカス',
  focusLabels: {
    design: 'デザイン',
    slides: 'スライド',
    brainstorm: 'ブレスト',
  },
  groundSearch: 'Google 検索で裏付け',
  searchOn: '検索オン',
  shareScreen: '画面を共有',
  chooseScreen: '画面を選択',
  shareMicOnly: 'マイクのみで開始',
  selectScreenStep: '画面を選択中…',
  allowMicStep: 'マイクを許可してください…',
  starting: '開始中…',
  screenShareDesktopOnly: '画面共有はデスクトップブラウザで利用できます。',
  noScreenShared: '画面は共有されていません。',
  micBlockedBanner: 'マイクがブロックされています。ブラウザで許可してから再試行してください。',
  disclaimer: '個人情報や機密情報は共有しないでください。',
  takeawaysCaption: 'セッションのまとめ生成:',
  recapBadge: '処理モデル:',
  sessionRecap: 'セッションのまとめ',
  copyTakeaways: 'まとめをコピー',
  copied: 'コピーしました',
  savedSnapshots: '保存したスナップショット',
  noSnapshots: 'このセッションで保存したスナップショットはありません。',
  sources: '参照ソース',
  noSearches: 'このセッションでの検索はありません。',
  takeaways: '主なポイント',
  generatingTakeaways: 'まとめを生成中:',
  noTakeaways: 'このセッションで抽出されたポイントはありません。',
  newSession: '新しいセッション',
  downloadNotes: 'ノートを保存 (.md)',
  downloadImage: '画像を保存',
  close: '閉じる',
  snapshotCount: (n) => `${n}枚のスナップショット`,
  durationLessThanMin: '1分未満',
  durationMinutes: (n) => `${n}分`,
  you: 'あなた',
  gemini: 'ミコ (AI)',
  ready: '待機中',
  disconnected: '切断されました',
  captionsPlaceholder: '字幕はここに表示されます。',
  mute: 'ミュート',
  unmute: 'ミュート解除',
  switchWindow: 'ウィンドウ切替',
  saveSnapshot: 'スナップショット',
  savedToRecap: (n) => `まとめに保存 (${n})`,
  saveSnapshotCount: (n) => `スナップショット (${n})`,
  saveSnapshotTitle: '画面と直近の字幕をセッションのまとめに保存',
  popOut: 'ポップアウト',
  end: '終了',
  pipPlaceholder: 'フローティングウィンドウで表示中です。',
  bringBack: '元に戻す',
  reconnect: '再接続',
  connectionLostDefault: '接続が切れました。文字起こしは保存されています。',
  audioPausedDisconnected: '切断中のため音声は一時停止中です。',
  showAvatar: 'アバター表示',
  hideAvatar: 'アバター非表示',
  keyConnected: 'APIキー接続済み',
  keyMissing: 'APIキー未設定',
  keyModalTitleConnected: 'Gemini APIキー',
  keyModalTitleMissing: 'Gemini APIキーを連携',
  keyModalClose: 'APIキー設定を閉じる',
  keyModalSelect: 'APIキーを選択',
  keyModalFallbackHint: '内蔵キーピッカーは AI Studio 内で動作します。外部では Settings → Secrets に GEMINI_API_KEY を設定するか、次から作成してください:',
  keyModalFreeTierHint: '課金未有効または Gemini Live にアクセスできない無料枠キーでは開始できません。',
  keyModalCopyPrefix: '使用するのは',
  keyModalCopyKey: 'Gemini APIキー',
  keyModalCopyBilling: '課金が有効',
  keyModalCopyAndAccess: 'で、次の機能にアクセスできる Google Cloud プロジェクトのキーです:',
  keyModalCopyLive: 'Gemini Live',
  keyModalCopyLiveDesc: '(リアルタイム音声・画面認識)',
  keyModalCopyAnd: 'および',
  keyModalCopyRecapDesc: '(セッションまとめ)。',
  avatarTitle: 'アバター & カメラ',
  avatarSample: 'ミコ (サンプル)',
  avatarLoading: 'アバター読み込み中…',
  avatarReady: '準備完了',
  avatarOpenFile: '.vrm / .inx / .mavatar',
  avatarUseSample: 'サンプルに戻す',
  avatarDropHint: '.vrm / .inx / .mavatar ファイルをここにドロップして変更できます。',
  avatarDropHere: 'ドロップして .vrm / .inx / .mavatar を開く',
  avatarLoadError: 'このファイルを開けませんでした。有効な .mavatar ファイルを選んでください。',
  inochiLoadError: 'Inochi2D アバター (.inx) を読み込めませんでした。WebGL2 を確認するか Miko (.mavatar) に切り替えてください。',
  vrmLoadError: 'VRM アバター (.vrm) を読み込めませんでした。ファイルを確認するか別のアバターに切り替えてください。',
  avatarTooLarge: 'ファイルサイズが 128 MiB を超えています。',
  avatarCredit: 'ミコ © Yuki Shindo (AITuber OnAir)',
  avatarTerms: '利用ガイドライン',
  avatarPrivacy: 'カメラ映像と顔追跡はこのブラウザ内でのみ処理されます。',
  camera: 'カメラ',
  cameraDevice: 'カメラデバイス',
  defaultDevice: '既定のデバイス',
  startCamera: 'カメラ開始',
  stopCamera: 'カメラ停止',
  calibrate: '正面を基準にする',
  calibrated: '基準姿勢を保存しました',
  calibrateHint: 'リラックスしてカメラを正面から見てから基準を設定してください。',
  bodyTracking: '体の動きを追跡 (実験的)',
  bodyTrackingHint: '肩・腰・腕が見えているときに上半身や腕を動かします。',
  mirror: '左右反転',
  sensitivity: '感度',
  smoothing: 'なめらかさ',
  cameraPreview: 'カメラ映像を表示',
  cameraStates: {
    stopped: 'カメラ停止中',
    starting: 'カメラとモデルを起動中…',
    running: 'カメラ準備完了',
    tracking: '顔を認識中',
    lost: '顔が見つかりません · 待機に戻ります',
    cameraBlocked: 'カメラがブロックされています。ブラウザで許可してください。',
    cameraUnavailable: 'カメラが見つからないか他のアプリが使用中です。',
    modelError: '顔追跡を開始できませんでした (WebGL を確認してください)。',
  },
  backgroundStopped: 'タブが非表示の間は追跡が停止します。前面に表示してください。',
  backgroundSlow: 'タブが非表示のため追跡が遅くなっています。',
  background: '背景',
  bgNone: '透過',
  bgStudio: 'スタジオグリーン',
  bgGreen: '緑 (クロマキー)',
  bgBlue: '青 (クロマキー)',
  bgCustom: 'カスタム色',
  framing: 'フレーミング',
  fitContain: '全体を表示',
  fitCover: '枠いっぱいに表示',
  expression: '表情',
  expressionHint: 'キー 1〜8 で表情を切り替えられます (1で通常)。',
  expressions: {
    neutral: '通常',
    smile: '笑顔',
    shy: '照れ',
    surprise: '驚き',
    halfLidded: 'ジト目',
    angry: '怒り',
    sad: '悲しみ',
    wink: 'ウインク',
  },
  lightingTitle: 'ライティング & 陰影',
  lightingEnabled: 'ライティングを有効にする',
  lightingHeight: '光源の高さ',
  lightingReach: '光の広がり',
  lightingIntensity: '光の強さ',
  lightingAmbient: '環境光',
  lightingColor: '光の色',
  lightingAmbientColor: '環境光の色',
  lightingMode: '陰影の種類',
  lightingSoft: 'やわらかい',
  lightingCel: 'セル調',
  lightingStrength: '陰影の強さ',
  lightingSoftness: 'なめらかさ',
  lightingSpecular: 'つや',
  lightingRim: 'リムライト',
  lightingDetail: '描線の凹凸',
  lightingShadow: '背後の影',
  lightingReset: 'リセット',
  lightingHandle: '光源の位置',
  lightingHint: 'プレビュー上の光源アイコンをドラッグして向きを変えられます。',
  lightingOn: 'ON',
  micTest: 'リップシンクテスト',
  micTestStop: 'テスト停止',
  micTestHint: 'セッション開始前にマイク音量で口パクを試せます。',
  micGain: 'マイク感度',
  effectsToggle: 'エフェクト & 光源',
  youAvatarTitle: 'あなた (カメラ)',
  partnerAvatarTitle: '対話相手 (AI)',
  partnerName: 'Aka',
  partnerQipao: 'Aka (Inochi2D)',
  partnerClassic: 'ミコ (.mavatar)',
  freeAiBadge: '無料AI · キー不要',
  noKeyNeeded: 'AITuber OnAir の無料AI（Gemini Nano / Pollinations）を使用。APIキーは不要です。',
  voiceReply: '音声で読み上げる',
  voiceOn: '読み上げオン',
  startSession: 'セッション開始',
  messagePlaceholder: 'メッセージを入力、またはマイクで話す…',
  send: '送信',
  listening: '聞き取り中…',
  thinking: '考え中…',
  speaking: '話し中…',
  replay: 'もう一度聞く',
  stopSpeaking: '停止',
  rateLimitHint: (sec) => `無料AIの送信間隔制限中です。約${sec}秒後に再送信してください。`,
  freeAiErrorHint: '無料AIに接続できませんでした。少し待って再試行してください。',
  speechUnsupported: 'このブラウザは音声入力に未対応です。テキスト入力をご利用ください。',
  micStartHint: '音声入力を開始',
  micStopHint: 'マイクを一時停止',
  partnerAka: 'Aka (Inochi2D)',
  partnerMidori: 'Midori (Inochi2D)',
  partnerLeafBoy: 'Leaf Boy (男性 · VRM)',
  partnerMale: '男性 VRoid (VRM)',
  partnerCreditAka: 'Aka © seagetch (CC BY 4.0 · Inochi2D).',
  partnerCreditMidori: 'Midori © seagetch (CC BY 4.0 · Inochi2D).',
  partnerCreditLeafBoy: 'Leaf Boy © Polygonal Mind (CC0 · VRM).',
  partnerCreditMale: 'VRoid HairSample Male © Pixiv Inc. (CC0 · VRM).',
  turnOffAvatar: 'アバターオフ',
  turnOnAvatar: 'アバターオン',
  avatarOffLabel: 'アバターはオフです',
};

const en: TranslationCatalog = {
  appName: 'Co-working partner',
  setupAria: 'Session setup',
  liveAria: 'Live session',
  postAria: 'Session recap',
  subtitleLine1: 'Share a window for real-time voice feedback,',
  subtitleLine2: 'camera-tracked avatar effects, and a takeaway recap.',
  languages: 'Language',
  addApiKey: 'Add API key',
  apiKey: 'API key',
  changeApiKey: 'Change API key',
  workspaceFocus: 'Workspace focus',
  focusLabels: {
    design: 'Design',
    slides: 'Slides',
    brainstorm: 'Brainstorm',
  },
  groundSearch: 'Ground with Google Search',
  searchOn: 'Search on',
  shareScreen: 'Share screen',
  chooseScreen: 'Choose a screen',
  shareMicOnly: 'Share mic only',
  selectScreenStep: 'Select a screen…',
  allowMicStep: 'Allow mic…',
  starting: 'Starting…',
  screenShareDesktopOnly: 'Screen sharing needs a desktop browser.',
  noScreenShared: 'No screen shared.',
  micBlockedBanner: 'Microphone is blocked. Allow it in your browser, then try again.',
  disclaimer: 'Do not share personal or sensitive information.',
  takeawaysCaption: 'Session takeaways generated by',
  recapBadge: 'Post-processed by',
  sessionRecap: 'Session recap',
  copyTakeaways: 'Copy takeaways',
  copied: 'Copied',
  savedSnapshots: 'Saved snapshots',
  noSnapshots: 'No screen snapshots saved this session.',
  sources: 'Sources',
  noSearches: 'No searches this session.',
  takeaways: 'Takeaways',
  generatingTakeaways: 'Generating takeaways with',
  noTakeaways: 'No takeaways captured this session.',
  newSession: 'New session',
  downloadNotes: 'Download notes (.md)',
  downloadImage: 'Download image',
  close: 'Close',
  snapshotCount: (n) => (n === 1 ? '1 snapshot' : `${n} snapshots`),
  durationLessThanMin: '< 1 min',
  durationMinutes: (n) => `${n} min`,
  you: 'You',
  gemini: 'Miko (AI)',
  ready: 'Ready',
  disconnected: 'Disconnected',
  captionsPlaceholder: 'Captions appear here.',
  mute: 'Mute',
  unmute: 'Unmute',
  switchWindow: 'Switch window',
  saveSnapshot: 'Save snapshot',
  savedToRecap: (n) => `Saved to recap (${n})`,
  saveSnapshotCount: (n) => `Save snapshot (${n})`,
  saveSnapshotTitle: 'Save a screenshot of your screen + recent captions to your session recap',
  popOut: 'Pop out',
  end: 'End',
  pipPlaceholder: 'Session is in the floating window.',
  bringBack: 'Bring back',
  reconnect: 'Reconnect',
  connectionLostDefault: 'Connection lost. Your transcript is saved.',
  audioPausedDisconnected: 'Audio paused while disconnected.',
  showAvatar: 'Show avatar',
  hideAvatar: 'Hide avatar',
  keyConnected: 'API key connected',
  keyMissing: 'No API key added',
  keyModalTitleConnected: 'Gemini API key',
  keyModalTitleMissing: 'Link your Gemini API key',
  keyModalClose: 'Close API key dialog',
  keyModalSelect: 'Select API key',
  keyModalFallbackHint: 'The built-in key picker opens when running inside AI Studio. Outside AI Studio, set GEMINI_API_KEY in Settings → Secrets or create a key in',
  keyModalFreeTierHint: 'Free-tier keys without billing or Gemini Live access won’t be able to start a session.',
  keyModalCopyPrefix: 'Use a',
  keyModalCopyKey: 'Gemini API key',
  keyModalCopyBilling: 'billing enabled',
  keyModalCopyAndAccess: 'from a Google Cloud project with',
  keyModalCopyLive: 'Gemini Live',
  keyModalCopyLiveDesc: '(real-time voice & screen vision)',
  keyModalCopyAnd: 'and',
  keyModalCopyRecapDesc: '(session recap).',
  avatarTitle: 'Avatar & Camera',
  avatarSample: 'Miko (sample)',
  avatarLoading: 'Loading avatar…',
  avatarReady: 'Ready',
  avatarOpenFile: '.vrm / .inx / .mavatar',
  avatarUseSample: 'Use sample Miko',
  avatarDropHint: 'Drop a .vrm, .inx, or .mavatar file here to switch character.',
  avatarDropHere: 'Drop .vrm / .inx / .mavatar file to open',
  avatarLoadError: 'Could not open this file. Choose a valid .mavatar archive.',
  inochiLoadError: 'Could not load the Inochi2D (.inx) avatar. Check WebGL2 support or switch to Miko (.mavatar).',
  vrmLoadError: 'Could not load the VRM (.vrm) avatar. Check the file or switch to another avatar.',
  avatarTooLarge: 'File exceeds the 128 MiB limit.',
  avatarCredit: 'Miko © Yuki Shindo (AITuber OnAir).',
  avatarTerms: 'Usage guidelines',
  avatarPrivacy: 'Camera frames and face tracking stay locally in your browser.',
  camera: 'Camera',
  cameraDevice: 'Camera device',
  defaultDevice: 'Default device',
  startCamera: 'Start camera',
  stopCamera: 'Stop camera',
  calibrate: 'Calibrate',
  calibrated: 'Neutral pose saved',
  calibrateHint: 'Look straight at the camera with relaxed eyes and a closed mouth, then calibrate.',
  bodyTracking: 'Track body movement (beta)',
  bodyTrackingHint: 'Uses visible shoulders, hips, elbows, and wrists.',
  mirror: 'Mirror',
  sensitivity: 'Sensitivity',
  smoothing: 'Smoothing',
  cameraPreview: 'Show camera preview',
  cameraStates: {
    stopped: 'Camera stopped',
    starting: 'Starting camera & model…',
    running: 'Camera ready',
    tracking: 'Tracking face',
    lost: 'Face lost · returning to idle',
    cameraBlocked: 'Camera access was blocked. Allow it in your browser.',
    cameraUnavailable: 'Camera unavailable or in use by another app.',
    modelError: 'Could not start face tracking (check WebGL support).',
  },
  backgroundStopped: 'Tracking stopped while this tab is hidden. Bring this window to the front.',
  backgroundSlow: 'Tracking is slow while this tab is hidden.',
  background: 'Background',
  bgNone: 'Transparent',
  bgStudio: 'Forest studio',
  bgGreen: 'Green (Chroma)',
  bgBlue: 'Blue (Chroma)',
  bgCustom: 'Custom color',
  framing: 'Framing',
  fitContain: 'Fit whole avatar',
  fitCover: 'Fill frame',
  expression: 'Expression',
  expressionHint: 'Keys 1–8 switch expressions (1 returns to neutral).',
  expressions: {
    neutral: 'Neutral',
    smile: 'Smile',
    shy: 'Shy',
    surprise: 'Surprised',
    halfLidded: 'Half-lidded',
    angry: 'Angry',
    sad: 'Sad',
    wink: 'Wink',
  },
  lightingTitle: 'Lighting & Shading',
  lightingEnabled: 'Enable lighting',
  lightingHeight: 'Light height',
  lightingReach: 'Light spread',
  lightingIntensity: 'Intensity',
  lightingAmbient: 'Ambient light',
  lightingColor: 'Light color',
  lightingAmbientColor: 'Ambient color',
  lightingMode: 'Shading',
  lightingSoft: 'Soft',
  lightingCel: 'Cel',
  lightingStrength: 'Strength',
  lightingSoftness: 'Smoothness',
  lightingSpecular: 'Gloss',
  lightingRim: 'Rim light',
  lightingDetail: 'Stroke relief',
  lightingShadow: 'Drop shadow',
  lightingReset: 'Reset lighting',
  lightingHandle: 'Light position',
  lightingHint: 'Drag the sun handle on the avatar preview to move the light.',
  lightingOn: 'ON',
  micTest: 'Mic lip-sync test',
  micTestStop: 'Stop mic test',
  micTestHint: 'Test local microphone lip-sync before starting a session.',
  micGain: 'Mic gain',
  effectsToggle: 'Effects & light',
  youAvatarTitle: 'You (Camera)',
  partnerAvatarTitle: 'Partner (AI)',
  partnerName: 'Aka',
  partnerQipao: 'Aka (Inochi2D)',
  partnerClassic: 'Miko (.mavatar)',
  freeAiBadge: 'Free AI · No key',
  noKeyNeeded: 'Powered by AITuber OnAir free AI (Gemini Nano / Pollinations) — no API key needed.',
  voiceReply: 'Speak replies aloud',
  voiceOn: 'Voice on',
  startSession: 'Start conversation',
  messagePlaceholder: 'Type a message or speak into your mic…',
  send: 'Send',
  listening: 'Listening…',
  thinking: 'Thinking…',
  speaking: 'Speaking…',
  replay: 'Replay',
  stopSpeaking: 'Stop',
  rateLimitHint: (sec) => `Free AI rate limit reached. Please wait about ${sec}s and send again.`,
  freeAiErrorHint: 'Could not reach the free AI right now. Please try again shortly.',
  speechUnsupported: 'Voice recognition is not supported in this browser. You can still type messages.',
  micStartHint: 'Start voice input',
  micStopHint: 'Pause microphone',
  partnerAka: 'Aka (Inochi2D)',
  partnerMidori: 'Midori (Inochi2D)',
  partnerLeafBoy: 'Leaf Boy (Male · VRM)',
  partnerMale: 'VRoid Man (VRM)',
  partnerCreditAka: 'Aka © seagetch (CC BY 4.0 · Inochi2D).',
  partnerCreditMidori: 'Midori © seagetch (CC BY 4.0 · Inochi2D).',
  partnerCreditLeafBoy: 'Leaf Boy © Polygonal Mind (CC0 · VRM).',
  partnerCreditMale: 'VRoid HairSample Male © Pixiv Inc. (CC0 · VRM).',
  turnOffAvatar: 'Turn off avatar',
  turnOnAvatar: 'Turn on avatar',
  avatarOffLabel: 'Avatar is off',
};

export const I18N: Record<AppLanguage, TranslationCatalog> = { vi, ja, en };

export function formatLocalizedDuration(t: TranslationCatalog, totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  if (safe < 60) return t.durationLessThanMin;
  return t.durationMinutes(Math.round(safe / 60));
}

export function formatLocalizedRecapMeta(
  t: TranslationCatalog,
  focusLabel: string,
  durationSec: number,
  pinCount: number
): string {
  return `${focusLabel} · ${formatLocalizedDuration(t, durationSec)} · ${t.snapshotCount(pinCount)}`;
}
