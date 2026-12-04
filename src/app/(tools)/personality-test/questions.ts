// 16유형 성격 검사 — 이 도구가 직접 쓴 문항 (공식 MBTI® 검사 아님). 동의할수록 앞 글자(E·S·T·J) 쪽 — reverse 면 뒷 글자 쪽
// 동점이 안 나오게: 축마다 7문항(홀수) + 답 점수는 모두 홀수(±1·±3, '보통' 없음) → 홀수 개 홀수의 합은 늘 홀수라 0 이 될 수 없음
export type Axis = 'EI' | 'SN' | 'TF' | 'JP';

export const QUESTIONS: { axis: Axis; text: string; reverse?: boolean }[] = [
  { axis: 'EI', text: '처음 보는 사람들과도 금방 이야기를 시작한다.' },
  { axis: 'SN', text: '새로운 아이디어보다 이미 검증된 방법이 더 믿음직하다.' },
  { axis: 'TF', text: '결정할 때 사람들의 기분보다 논리와 사실을 먼저 본다.' },
  { axis: 'JP', text: '여행을 가면 일정을 미리 꼼꼼하게 짜 둔다.' },
  { axis: 'EI', text: '혼자 보내는 주말이 사람들과 어울리는 주말보다 편하다.', reverse: true },
  { axis: 'SN', text: '대화를 하다 보면 "만약에 ~라면?" 같은 상상으로 자주 빠진다.', reverse: true },
  { axis: 'TF', text: '친구가 고민을 말하면 해결책보다 공감을 먼저 해 준다.', reverse: true },
  { axis: 'JP', text: '마감이 다가와야 일에 속도가 붙는다.', reverse: true },
  { axis: 'EI', text: '여러 사람 앞에서 말하는 것이 크게 부담스럽지 않다.' },
  { axis: 'SN', text: '설명서를 처음부터 차례대로 읽고 따라 하는 편이다.' },
  { axis: 'TF', text: '틀린 점이 보이면 상대가 서운해도 바로 말해 주는 게 낫다.' },
  { axis: 'JP', text: '책상과 파일이 정리되어 있어야 마음이 편하다.' },
  { axis: 'EI', text: '사람들과 오래 있으면 혼자 쉬는 시간이 꼭 필요하다.', reverse: true },
  { axis: 'SN', text: '세부 내용보다 전체 흐름과 의미가 더 궁금하다.', reverse: true },
  { axis: 'TF', text: '다툼이 생기면 누가 맞는지보다 관계가 상하지 않는 게 중요하다.', reverse: true },
  { axis: 'JP', text: '계획이 갑자기 바뀌어도 오히려 재미있다.', reverse: true },
  { axis: 'EI', text: '생각을 말로 꺼내면서 정리하는 편이다.' },
  { axis: 'SN', text: '지금 눈앞에 있는 일과 현실적인 결과에 집중한다.' },
  { axis: 'TF', text: '칭찬보다 정확한 평가를 들을 때 더 도움이 된다.' },
  { axis: 'JP', text: '할 일 목록을 만들고 하나씩 지워 나가는 게 좋다.' },
  { axis: 'EI', text: '모임에서 먼저 말을 걸기보다 누가 말을 걸어 주길 기다린다.', reverse: true },
  { axis: 'SN', text: '같은 일을 해도 늘 새로운 방식을 시도해 보고 싶다.', reverse: true },
  { axis: 'TF', text: '영화나 이야기를 보면 쉽게 감정 이입을 한다.', reverse: true },
  { axis: 'JP', text: '선택지를 열어 두고 마지막까지 결정을 미루는 편이다.', reverse: true },
  { axis: 'EI', text: '새로운 모임에 가면 여러 사람과 두루 이야기를 나눈다.' },
  { axis: 'SN', text: '일을 할 때 꼼꼼한 확인보다 직감을 믿고 따르는 편이다.', reverse: true },
  { axis: 'TF', text: '부탁을 거절할 때 이유가 분명하면 크게 미안해하지 않는다.' },
  { axis: 'JP', text: '그날 기분에 따라 할 일을 정하는 편이다.', reverse: true },
];

// 4단계 답을 같은 간격으로 — 점수가 모두 홀수라 동점이 없음 (위 설명)
export const SCALE = [
  { value: -3, label: '전혀 아니다' },
  { value: -1, label: '아니다' },
  { value: 1, label: '그렇다' },
  { value: 3, label: '매우 그렇다' },
];
export const SCALE_MAX = 3;

export const AXES: { axis: Axis; first: string; second: string; firstName: string; secondName: string }[] = [
  { axis: 'EI', first: 'E', second: 'I', firstName: '외향', secondName: '내향' },
  { axis: 'SN', first: 'S', second: 'N', firstName: '감각', secondName: '직관' },
  { axis: 'TF', first: 'T', second: 'F', firstName: '사고', secondName: '감정' },
  { axis: 'JP', first: 'J', second: 'P', firstName: '판단', secondName: '인식' },
];

export const TYPES: Record<string, { name: string; desc: string }> = {
  ISTJ: { name: '성실한 관리자', desc: '책임감이 강하고 꼼꼼해요. 약속과 규칙을 지키며 맡은 일을 끝까지 해내요.' },
  ISFJ: { name: '든든한 수호자', desc: '조용하고 따뜻해요. 주변 사람을 세심하게 챙기고 묵묵히 도와줘요.' },
  INFJ: { name: '통찰하는 조언자', desc: '사람의 마음을 깊이 이해하고, 의미 있는 일에 꾸준히 힘을 쏟아요.' },
  INTJ: { name: '전략가', desc: '멀리 보고 계획을 세워요. 스스로 세운 기준이 높고 혼자서도 깊이 파고들어요.' },
  ISTP: { name: '만능 해결사', desc: '차분하고 실용적이에요. 문제가 생기면 직접 손대 보며 원리를 찾아내요.' },
  ISFP: { name: '자유로운 예술가', desc: '온화하고 감각이 뛰어나요. 지금 이 순간과 자기만의 취향을 소중히 여겨요.' },
  INFP: { name: '이상을 꿈꾸는 중재자', desc: '마음이 따뜻하고 자기 가치관이 뚜렷해요. 다른 사람의 가능성을 믿어 줘요.' },
  INTP: { name: '논리적인 탐구자', desc: '호기심이 많고 분석을 좋아해요. 원리와 이론을 끝까지 따져 보는 걸 즐겨요.' },
  ESTP: { name: '행동파 모험가', desc: '활동적이고 순발력이 좋아요. 일단 해 보며 상황을 빠르게 풀어 가요.' },
  ESFP: { name: '분위기 메이커', desc: '밝고 사교적이에요. 사람들과 즐거운 시간을 만드는 데 재능이 있어요.' },
  ENFP: { name: '열정적인 활동가', desc: '아이디어가 넘치고 사람을 좋아해요. 새로운 가능성에 쉽게 설레요.' },
  ENTP: { name: '재치 있는 발명가', desc: '말재주가 좋고 도전을 즐겨요. 기존 방식에 질문을 던지며 새 길을 찾아요.' },
  ESTJ: { name: '엄격한 관리자', desc: '체계적이고 추진력이 있어요. 일을 정리해서 효율적으로 이끌어 가요.' },
  ESFJ: { name: '친절한 사교가', desc: '다정하고 협조적이에요. 함께하는 사람들이 편안하도록 분위기를 챙겨요.' },
  ENFJ: { name: '정의로운 리더', desc: '사람들의 성장을 돕는 걸 좋아해요. 따뜻한 말로 모두를 한 방향으로 모아요.' },
  ENTJ: { name: '대담한 지휘관', desc: '목표가 뚜렷하고 결단력이 있어요. 큰 그림을 그리고 사람들을 이끌어요.' },
};
