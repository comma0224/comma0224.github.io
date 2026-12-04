// 더미 글 — 한글 예시 문장 또는 Lorem ipsum. 같은 seed 면 같은 글(미리 굽는 화면에 난수를 넣지 않으려고)

export type Lang = 'ko' | 'en';

// 화면 채우기용 한글 문장 — 뜻은 있지만 특정 내용이 없는 평범한 문장
const KO = [
  '오늘은 하늘이 맑아서 산책하기 좋은 날이에요.',
  '작은 습관이 모여 큰 변화를 만들어요.',
  '새로운 기능을 소개하는 글이 이곳에 들어가요.',
  '여기에 들어갈 내용은 아직 정해지지 않았어요.',
  '사용자는 원하는 정보를 쉽고 빠르게 찾을 수 있어요.',
  '이 문단은 화면 배치를 확인하려고 넣은 예시 글이에요.',
  '따뜻한 차 한 잔과 함께 하루를 시작해 보세요.',
  '버튼을 누르면 다음 단계로 넘어가요.',
  '자세한 설명은 아래에서 다시 다룰게요.',
  '계절이 바뀌면서 거리의 풍경도 조금씩 달라져요.',
  '긴 글이 들어갔을 때 줄바꿈이 어떻게 되는지 살펴봐요.',
  '모든 항목은 나중에 실제 내용으로 바뀔 예정이에요.',
  '함께 일하는 사람들과 생각을 나누는 시간은 소중해요.',
  '제목 아래에는 짧은 소개 문장이 들어가면 좋아요.',
  '천천히 읽어 보고 궁금한 점이 있으면 알려 주세요.',
  '좋은 디자인은 눈에 띄지 않게 사용을 돕는다고 해요.',
  '주말에는 가까운 공원에서 여유를 즐겨 보세요.',
  '정리된 화면은 읽는 사람의 시간을 아껴 줘요.',
  '이 영역에는 목록이나 카드가 들어갈 수 있어요.',
  '처음 쓰는 사람도 헤매지 않도록 안내 문구를 넣어요.',
  '글자 크기와 줄 간격에 따라 읽는 느낌이 달라져요.',
  '바쁜 하루 속에서도 잠깐 쉬어 가는 시간이 필요해요.',
  '예시 문장은 무작위로 골라서 이어 붙였어요.',
  '저장한 내용은 언제든 다시 불러올 수 있어요.',
];

// 라틴어 Lorem ipsum 낱말 (퍼블릭 도메인)
const EN_WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
const EN_FIRST = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

// 같은 seed 면 같은 글 — 첫 화면은 고정 seed, '다시 만들기' 에서 새 seed (렌더 중 crypto 금지)
function seeded(seed: number) {
  let a = seed;
  return (n: number) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
  };
}

function enSentence(pick: (n: number) => number) {
  const words = Array.from({ length: 6 + pick(9) }, () => EN_WORDS[pick(EN_WORDS.length)]);
  if (words.length > 8) words[3 + pick(3)] += ',';
  const text = words.join(' ');
  return text[0].toUpperCase() + text.slice(1) + '.';
}

export function generate(lang: Lang, count: number, seed: number, startLorem: boolean) {
  const pick = seeded(seed);
  // 한글 문장은 문단 안에서 겹치지 않게 (같은 문장이 연달아 나오면 어색함)
  const koParagraph = (n: number) => {
    const left = [...KO];
    return Array.from({ length: Math.min(n, left.length) }, () => left.splice(pick(left.length), 1)[0]);
  };
  return Array.from({ length: count }, (_, p) => {
    const n = 3 + pick(3);
    return (lang === 'ko' ? koParagraph(n) : Array.from({ length: n }, (_, s) => (p === 0 && s === 0 && startLorem ? EN_FIRST : enSentence(pick)))).join(' ');
  });
}
