// 이름 로마자 표기 — 국어의 로마자 표기법(2000, 문화관광부 고시). 이름은 발음 변화(동화)를 적지 않음

const INITIAL = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MEDIAL = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
// 받침은 대표음으로 (ㄼ 은 ㄹ — 여덟 yeodeol)
const FINAL = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
const RIEUL_FINAL = 8;
const RIEUL_INITIAL = 5;

function parts(ch: string) {
  const code = ch.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return null;
  return { i: Math.floor(code / 588), m: Math.floor((code % 588) / 28), f: code % 28 };
}

// 음절마다 따로 적고, ㄹㄹ 만 ll 로 (예: 홍길동 → Gildong, 별리 → Byeolli)
export function romanize(text: string) {
  let out = '';
  let prevFinal = -1;
  for (const ch of text) {
    const p = parts(ch);
    if (!p) {
      out += ch;
      prevFinal = -1;
      continue;
    }
    const initial = p.i === RIEUL_INITIAL && prevFinal === RIEUL_FINAL ? 'l' : INITIAL[p.i];
    out += initial + MEDIAL[p.m] + FINAL[p.f];
    prevFinal = p.f;
  }
  return out;
}

export const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// 이름 음절 사이 붙임표 (Gil-dong)
export const romanizeGiven = (given: string, hyphen: boolean) =>
  hyphen ? [...given].map(romanize).filter(Boolean).join('-') : romanize(given);

// 성 — 표기법대로 적은 것과 다르게 흔히 쓰는 표기 (여권 등록이 많은 순)
export const SURNAME_COMMON: Record<string, string[]> = {
  김: ['Kim'], 이: ['Lee', 'Yi', 'Rhee'], 박: ['Park', 'Pak'], 최: ['Choi', 'Choe'], 정: ['Jung', 'Jeong', 'Chung'],
  강: ['Kang'], 조: ['Cho', 'Jo'], 윤: ['Yoon', 'Yun'], 장: ['Jang', 'Chang'], 임: ['Lim', 'Im', 'Rim'],
  한: ['Han'], 오: ['Oh'], 서: ['Seo', 'Suh'], 신: ['Shin', 'Sin'], 권: ['Kwon'], 황: ['Hwang'], 안: ['Ahn', 'An'],
  송: ['Song'], 류: ['Ryu', 'Yoo', 'Yu'], 유: ['Yoo', 'Yu'], 전: ['Jeon', 'Jun', 'Chun'], 홍: ['Hong'], 고: ['Ko', 'Go'],
  문: ['Moon', 'Mun'], 양: ['Yang'], 손: ['Son', 'Sohn'], 배: ['Bae'], 백: ['Baek', 'Paik'], 허: ['Heo', 'Huh'],
  남: ['Nam'], 심: ['Shim', 'Sim'], 노: ['Noh', 'Roh', 'No'], 하: ['Ha'], 곽: ['Kwak'], 성: ['Sung', 'Seong'],
  차: ['Cha'], 주: ['Joo', 'Ju', 'Chu'], 우: ['Woo'], 구: ['Koo', 'Gu'], 민: ['Min'], 나: ['Na', 'Ra'], 진: ['Jin', 'Chin'],
  지: ['Ji'], 엄: ['Um', 'Eom'], 채: ['Chae'], 원: ['Won'], 천: ['Cheon', 'Chun'], 방: ['Bang'], 공: ['Kong'],
  현: ['Hyun'], 함: ['Ham'], 변: ['Byun', 'Byeon'], 염: ['Yeom', 'Yum'], 여: ['Yeo'], 추: ['Choo', 'Chu'], 도: ['Do'],
  소: ['So'], 석: ['Seok', 'Suk'], 선: ['Sun', 'Seon'], 설: ['Seol', 'Sul'], 마: ['Ma'], 길: ['Gil', 'Kil'], 연: ['Yeon'],
  표: ['Pyo'], 명: ['Myung'], 기: ['Ki'], 반: ['Ban'], 왕: ['Wang'], 금: ['Keum', 'Geum'], 육: ['Yook', 'Yuk'],
  인: ['In'], 맹: ['Maeng'], 제: ['Je'], 모: ['Mo'], 탁: ['Tak'], 국: ['Kook', 'Guk'], 은: ['Eun'], 경: ['Kyung'],
  봉: ['Bong'], 부: ['Boo', 'Bu'], 황보: ['Hwangbo'], 남궁: ['Namgung', 'Namkung'], 제갈: ['Jegal'], 선우: ['Sunwoo', 'Seonu'], 독고: ['Dokgo'],
};
