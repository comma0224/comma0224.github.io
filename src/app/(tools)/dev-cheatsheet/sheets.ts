// 개발 참조표 — [이름(코드), 설명] 목록. 직접 정리한 일반 지식이라 출처 표시가 필요 없다

interface Sheet {
  id: string;
  name: string;
  columns: [string, string];
  rows: [string, string][];
  mono?: boolean; // 왼쪽 열을 코드 글꼴로
}

// ASCII 0~127 — 제어 문자는 이름
const CONTROL = ['NUL', 'SOH', 'STX', 'ETX', 'EOT', 'ENQ', 'ACK', 'BEL', 'BS (백스페이스)', 'TAB (탭)', 'LF (줄바꿈 \\n)', 'VT', 'FF', 'CR (\\r)', 'SO', 'SI', 'DLE', 'DC1', 'DC2', 'DC3', 'DC4', 'NAK', 'SYN', 'ETB', 'CAN', 'EM', 'SUB', 'ESC', 'FS', 'GS', 'RS', 'US'];
const ascii: [string, string][] = Array.from({ length: 128 }, (_, i) => {
  const char = i < 32 ? CONTROL[i] : i === 32 ? '공백' : i === 127 ? 'DEL' : String.fromCharCode(i);
  return [`${i} · 0x${(i | 0x100).toString(16).toUpperCase().slice(1)}`, char];
});

export const SHEETS: Sheet[] = [
  { id: 'ascii', name: 'ASCII', columns: ['10진 · 16진', '문자'], rows: ascii, mono: true },
  {
    id: 'sort',
    name: '정렬 알고리즘',
    columns: ['알고리즘', '시간(평균 / 최악) · 공간 · 안정'],
    rows: [
      ['버블 정렬', 'O(n²) / O(n²) · O(1) · 안정 — 이웃끼리 바꾸기, 교육용'],
      ['선택 정렬', 'O(n²) / O(n²) · O(1) · 불안정 — 가장 작은 것을 골라 앞으로'],
      ['삽입 정렬', 'O(n²) / O(n²) · O(1) · 안정 — 거의 정렬된 데이터에 빠름(O(n))'],
      ['병합 정렬', 'O(n log n) / O(n log n) · O(n) · 안정 — 나눠서 정렬 후 합치기'],
      ['퀵 정렬', 'O(n log n) / O(n²) · O(log n) · 불안정 — 기준값으로 나누기, 실제로 가장 빠른 편'],
      ['힙 정렬', 'O(n log n) / O(n log n) · O(1) · 불안정 — 힙에서 하나씩 꺼내기'],
      ['팀 정렬', 'O(n log n) / O(n log n) · O(n) · 안정 — 삽입+병합, Java·Python·JS 기본 정렬'],
      ['계수 정렬', 'O(n + k) · O(k) · 안정 — 값 범위(k)가 작은 정수'],
      ['기수 정렬', 'O(d·(n + k)) · O(n + k) · 안정 — 자릿수(d)별로'],
    ],
  },
  {
    id: 'sql',
    name: 'SQL',
    columns: ['문법', '설명'],
    mono: true,
    rows: [
      ['SELECT a, b FROM t WHERE c = 1', '조건에 맞는 행 조회'],
      ['SELECT DISTINCT a FROM t', '중복 없이 조회'],
      ['ORDER BY a DESC LIMIT 10 OFFSET 20', '정렬 후 21~30번째'],
      ['GROUP BY a HAVING COUNT(*) > 1', '묶어서 집계, 집계 결과로 거르기'],
      ['INNER JOIN u ON u.id = t.user_id', '양쪽 모두 있는 행만'],
      ['LEFT JOIN u ON u.id = t.user_id', '왼쪽은 모두, 오른쪽은 있으면'],
      ['INSERT INTO t (a, b) VALUES (1, 2)', '행 추가'],
      ['UPDATE t SET a = 1 WHERE id = 3', '수정 (WHERE 빠뜨리지 않기)'],
      ['DELETE FROM t WHERE id = 3', '삭제 (WHERE 빠뜨리지 않기)'],
      ['CREATE INDEX idx_a ON t (a)', '인덱스 생성'],
      ['ALTER TABLE t ADD COLUMN c INT', '열 추가'],
      ['WITH x AS (SELECT ...) SELECT * FROM x', '이름 붙인 하위 쿼리(CTE)'],
      ['ROW_NUMBER() OVER (PARTITION BY a ORDER BY b)', '묶음 안 순번 (창 함수)'],
      ['COALESCE(a, 0)', 'NULL 이면 다른 값'],
      ['CASE WHEN a > 0 THEN 1 ELSE 0 END', '조건 값'],
      ['BEGIN; ... COMMIT; / ROLLBACK;', '트랜잭션'],
    ],
  },
  {
    id: 'git',
    name: 'Git',
    columns: ['명령', '설명'],
    mono: true,
    rows: [
      ['git status', '바뀐 파일 보기'],
      ['git add -p', '바뀐 부분을 골라서 올리기'],
      ['git commit -m "메시지"', '커밋'],
      ['git commit --amend', '마지막 커밋 고치기 (올리기 전만)'],
      ['git switch -c 새가지', '새 브랜치 만들고 옮기기'],
      ['git switch main', '브랜치 옮기기'],
      ['git pull --rebase', '원격 변경을 받아 내 커밋을 위에 다시 쌓기'],
      ['git push -u origin 가지', '처음 올리기 (추적 연결)'],
      ['git log --oneline --graph', '커밋 흐름 한 줄씩'],
      ['git diff --staged', '올린(add) 변경 보기'],
      ['git restore 파일', '파일 변경 되돌리기 (작업 중인 것)'],
      ['git restore --staged 파일', 'add 취소'],
      ['git stash / git stash pop', '하던 일 잠깐 치워 두기 / 꺼내기'],
      ['git reset --soft HEAD~1', '마지막 커밋 취소, 변경은 남김'],
      ['git revert 커밋', '그 커밋을 되돌리는 새 커밋'],
      ['git cherry-pick 커밋', '다른 브랜치 커밋 하나 가져오기'],
      ['git tag v1.0 && git push --tags', '태그 달기'],
    ],
  },
  {
    id: 'regex',
    name: '자주 쓰는 정규식',
    columns: ['정규식', '설명'],
    mono: true,
    rows: [
      ['^01[016789]-?\\d{3,4}-?\\d{4}$', '휴대폰 번호 (하이픈 있어도 없어도)'],
      ['^0\\d{1,2}-?\\d{3,4}-?\\d{4}$', '일반 전화번호'],
      ['^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+$', '이메일 (간단)'],
      ['^\\d{6}-?[1-4]\\d{6}$', '주민등록번호 형식 (검증 아님)'],
      ['^\\d{3}-?\\d{2}-?\\d{5}$', '사업자등록번호 형식'],
      ['^\\d{5}$', '우편번호 (5자리)'],
      ['^[가-힣]{2,5}$', '한글 이름 2~5자'],
      ['[ㄱ-ㅎㅏ-ㅣ가-힣]', '한글 한 글자 (자모 포함)'],
      ['^(?=.*[A-Za-z])(?=.*\\d)(?=.*[^\\w\\s]).{8,}$', '비밀번호: 영문·숫자·특수문자 포함 8자 이상'],
      ['^https?:\\/\\/[^\\s]+$', 'http·https 주소'],
      ['^\\d{4}-\\d{2}-\\d{2}$', '날짜 YYYY-MM-DD'],
      ['^([01]\\d|2[0-3]):[0-5]\\d$', '시각 HH:MM (24시간)'],
      ['^((25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(25[0-5]|2[0-4]\\d|1?\\d?\\d)$', 'IPv4 주소'],
      ['^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$', '색 코드 (#fff, #ffffff)'],
      ['\\B(?=(\\d{3})+(?!\\d))', '숫자 세 자리마다 쉼표 넣을 자리 (replace 로 ",")'],
      ['^\\s+|\\s+$', '앞뒤 공백 (g 플래그로 지우기)'],
    ],
  },
  {
    id: 'http-methods',
    name: 'HTTP 메서드',
    columns: ['메서드', '설명'],
    mono: true,
    rows: [
      ['GET', '조회. 본문 없음, 안전·멱등'],
      ['POST', '생성·처리. 멱등 아님'],
      ['PUT', '전체 바꾸기. 멱등'],
      ['PATCH', '일부 바꾸기'],
      ['DELETE', '삭제. 멱등'],
      ['HEAD', 'GET 과 같지만 헤더만'],
      ['OPTIONS', '가능한 메서드 확인 (CORS 사전 요청)'],
    ],
  },
];
