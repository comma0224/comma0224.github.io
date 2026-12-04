import { randomIndex } from '@/lib/random';

const pick = <T,>(list: readonly T[]) => list[randomIndex(list.length)];

const KO_ADJ = ['용감한', '날쌘', '빠른', '지혜로운', '신비한', '차가운', '뜨거운', '조용한', '화려한', '밝은', '거친', '부드러운', '영리한', '엉뚱한', '씩씩한', '당찬', '느긋한', '활발한', '예리한', '묵직한', '날렵한', '기묘한', '푸른', '붉은', '황금빛', '은빛', '빛나는', '고요한', '배고픈', '졸린', '수상한', '바쁜'];
const KO_NOUN = ['호랑이', '독수리', '늑대', '여우', '곰', '기사', '마법사', '궁수', '탐험가', '사냥꾼', '검객', '현자', '나그네', '폭풍', '번개', '바람', '구름', '파도', '별', '달', '고래', '부엉이', '너구리', '다람쥐', '감자', '고구마', '만두', '도토리'];
const CUTE_ADJ = ['복숭아', '딸기', '바나나', '솜사탕', '말랑', '몽실', '뽀송', '보들', '폭신', '쪼꼬', '토실', '꼬물', '방실', '달콤', '포근', '반짝'];
const CUTE_NOUN = ['토끼', '고양이', '강아지', '햄스터', '판다', '병아리', '오리', '거북이', '코알라', '다람쥐', '수달', '펭귄', '알파카', '쿠키', '머핀', '푸딩', '젤리', '찹쌀떡'];
const FANTASY_PREFIX = ['어둠의', '빛의', '폭풍의', '불꽃의', '얼음의', '천둥의', '별빛의', '달빛의', '황혼의', '새벽의', '심연의', '창공의', '대지의', '바람의', '시간의', '운명의', '고대의', '전설의'];
const FANTASY_NOUN = ['기사', '마법사', '궁수', '전사', '현자', '파수꾼', '사령관', '사냥꾼', '연금술사', '검성', '마왕', '신관', '암살자', '성기사', '소환사', '주술사', '용사', '방랑자'];
const EN_ADJ = ['Brave', 'Swift', 'Dark', 'Bright', 'Silent', 'Wild', 'Cool', 'Fierce', 'Noble', 'Epic', 'Mighty', 'Rapid', 'Lunar', 'Solar', 'Shadow', 'Storm', 'Frost', 'Blaze', 'Iron', 'Golden', 'Silver', 'Crimson', 'Azure', 'Mystic', 'Neon', 'Cyber', 'Lazy', 'Happy'];
const EN_NOUN = ['Tiger', 'Eagle', 'Wolf', 'Dragon', 'Phoenix', 'Knight', 'Wizard', 'Archer', 'Hunter', 'Falcon', 'Raven', 'Panther', 'Ghost', 'Titan', 'Legend', 'Blade', 'Nova', 'Pulse', 'Rider', 'Fox', 'Bear', 'Otter', 'Panda', 'Cat', 'Owl', 'Comet'];

export const STYLES = [
  { key: 'korean', label: '한글', make: () => `${pick(KO_ADJ)}${pick(KO_NOUN)}` },
  { key: 'cute', label: '귀여운', make: () => `${pick(CUTE_ADJ)}${pick(CUTE_NOUN)}` },
  { key: 'fantasy', label: '게임·판타지', make: () => `${pick(FANTASY_PREFIX)}${pick(FANTASY_NOUN)}` },
  { key: 'english', label: '영문', make: () => `${pick(EN_ADJ)}${pick(EN_NOUN)}` },
  { key: 'englishNumber', label: '영문+숫자', make: () => `${pick(EN_ADJ)}${pick(EN_NOUN)}${randomIndex(1000)}` },
] as const;

export type StyleKey = (typeof STYLES)[number]['key'];

// 겹치지 않게 count 개 (조합이 모자라면 있는 만큼)
export function generate(style: StyleKey, count: number) {
  const make = STYLES.find((s) => s.key === style)!.make;
  const out = new Set<string>();
  for (let tries = 0; out.size < count && tries < count * 20; tries++) out.add(make());
  return [...out];
}
