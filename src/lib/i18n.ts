"use client";

import { localValue } from "@/lib/local-value";

// 다국어(루트 CLAUDE.md '문구·다국어') — 사전 하나, 한국어 글자가 열쇠라 코드에서 그대로 읽히고 오타는 형식 검사가 잡는다.
// 화면은 <T w="삭제" />(서버 부품 안에서도), 속성·알림은 useT() · t(). 사전에 넣는 건 여러 화면이 같이 쓰는 기본 단어만.
// 서버·첫 그리기는 한국어(Cloudflare 가 모두에게 같은 HTML 을 보관) — 다른 언어는 화면이 준비되면 바로 바뀐다
export type Lang = "ko" | "en" | "ja";

/** 메뉴에 보이는 이름은 그 언어로 */
export const LANGS: { value: Lang; label: string }[] = [
  { value: "ko", label: "한국어" },
  { value: "en", label: "English" },
  { value: "ja", label: "日本語" },
];

// 실패·부정 문장은 끝에 '..'(언어마다 같게)
const WORDS = {
  // 동작
  추가: ["Add", "追加"],
  만들기: ["Create", "作成"],
  수정: ["Edit", "編集"],
  삭제: ["Delete", "削除"],
  저장: ["Save", "保存"],
  취소: ["Cancel", "キャンセル"],
  닫기: ["Close", "閉じる"],
  복사: ["Copy", "コピー"],
  "다시 시도": ["Retry", "再試行"],
  찾기: ["Search", "検索"],
  보내기: ["Send", "送信"],
  시작: ["Start", "開始"],
  멈춤: ["Pause", "一時停止"],
  "이름 바꾸기": ["Rename", "名前を変更"],
  전체: ["All", "すべて"],
  "더 보기": ["More", "もっと見る"],
  설명: ["Help", "ヘルプ"],
  페이지: ["Pages", "ページ"],
  "이전 페이지": ["Previous page", "前のページ"],
  "다음 페이지": ["Next page", "次のページ"],
  재생: ["Play", "再生"],
  일시정지: ["Pause", "一時停止"],
  "재생 위치": ["Seek", "再生位置"],
  "소리 켜기": ["Unmute", "ミュート解除"],
  "소리 끄기": ["Mute", "ミュート"],
  "이전 달": ["Previous month", "前の月"],
  "다음 달": ["Next month", "次の月"],
  오늘: ["Today", "今日"],
  지우기: ["Clear", "クリア"],
  // 상태·결과
  "비어 있어요..": ["Nothing here..", "何もありません.."],
  "못 찾았어요..": ["Not found..", "見つかりませんでした.."],
  "찾을 수 없어요..": ["Page not found..", "ページが見つかりません.."],
  "불러오고 있어요": ["Loading", "読み込み中"],
  "불러오지 못했어요..": ["Couldn't load..", "読み込めませんでした.."],
  없음: ["None", "なし"],
  저장했어요: ["Saved", "保存しました"],
  삭제했어요: ["Deleted", "削除しました"],
  복사했어요: ["Copied", "コピーしました"],
  "복사하지 못했어요..": ["Couldn't copy..", "コピーできませんでした.."],
  "빈칸을 채워 주세요": ["Please fill in this field", "入力してください"],
  "이메일 형식이 아니에요..": ["That's not an email address..", "メールアドレスの形式ではありません.."],
  // 틀(헤더·메뉴·푸터)
  로그인: ["Log in", "ログイン"],
  로그아웃: ["Log out", "ログアウト"],
  회원가입: ["Sign up", "新規登録"],
  "내 정보": ["My account", "マイページ"],
  "내 계정": ["My account", "アカウント"],
  알림: ["Notifications", "通知"],
  "모두 읽음": ["Mark all read", "すべて既読"],
  메뉴: ["Menu", "メニュー"],
  "메뉴 접기": ["Collapse menu", "メニューを閉じる"],
  "메뉴 펴기": ["Expand menu", "メニューを開く"],
  도구: ["Tools", "ツール"],
  "화면 설정": ["Display", "表示設定"],
  "화면 모드": ["Mode", "表示モード"],
  "기기 설정": ["System", "システム"],
  밝게: ["Light", "ライト"],
  어둡게: ["Dark", "ダーク"],
  테마: ["Theme", "テーマ"],
  언어: ["Language", "言語"],
  라벤더: ["Lavender", "ラベンダー"],
  하늘: ["Sky", "スカイ"],
  새싹: ["Sprout", "新芽"],
  복숭아: ["Peach", "ピーチ"],
  모노: ["Mono", "モノ"],
  이용약관: ["Terms", "利用規約"],
  "개인정보 처리방침": ["Privacy", "プライバシーポリシー"],
  문의: ["Contact", "お問い合わせ"],
  // 입력칸 이름
  이메일: ["Email", "メール"],
  비밀번호: ["Password", "パスワード"],
  이름: ["Name", "名前"],
  제목: ["Title", "タイトル"],
  내용: ["Content", "内容"],
  날짜: ["Date", "日付"],
  시각: ["Time", "時刻"],
  시: ["Hour", "時"],
  분: ["Minute", "分"],
} as const satisfies Record<string, readonly [en: string, ja: string]>;

export type Word = keyof typeof WORDS;

const isLang = (v: unknown): v is Lang => v === "ko" || v === "en" || v === "ja";
const lang = localValue<Lang>("lang", "ko", (v) => (isLang(v) ? v : undefined));

const translate = (l: Lang, w: Word): string => (l === "ko" ? w : WORDS[w][l === "en" ? 0 : 1]);

export const useLang = lang.use;
/** 부품 밖에서 지금 언어 */
export const getLang = lang.get;

export function setLang(l: Lang) {
  lang.set(l);
  document.documentElement.lang = l;
}

/** 고른 언어로 — 부품 안에서(언어를 바꾸면 다시 그림) */
export function useT() {
  const l = lang.use();
  return (w: Word) => translate(l, w);
}

/** 부품 밖(알림 문장 등) — 부르는 순간의 언어 */
export const t = (w: Word) => translate(lang.get(), w);

/** 화면 글자 — 서버 부품 안에서도 쓴다 */
export function T({ w }: { w: Word }) {
  return useT()(w);
}

