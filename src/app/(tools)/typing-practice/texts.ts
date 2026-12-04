// 낱말·긴 글 — 낱말은 자주 쓰는 말, 긴 글은 저작권이 끝난 작품(지은이 사망 70년 지남)과 직접 쓴 글

export const KOREAN_WORDS = [
  '바다', '하늘', '나무', '기차', '바람', '사과', '학교', '친구', '가족', '여행', '구름', '노래', '자전거', '도서관', '시장',
  '컴퓨터', '키보드', '연필', '공책', '창문', '의자', '책상', '거울', '시계', '우산', '모자', '신발', '가방', '편지', '사진',
  '봄비', '여름', '가을', '겨울', '눈사람', '무지개', '햇살', '달빛', '별자리', '바닷가', '산책', '등산', '낚시', '캠핑', '소풍',
  '김치', '비빔밥', '떡볶이', '냉면', '라면', '김밥', '만두', '호떡', '팥빙수', '커피', '우유', '주스', '빵집', '식당', '부엌',
  '강아지', '고양이', '토끼', '다람쥐', '거북이', '코끼리', '호랑이', '사자', '기린', '펭귄', '참새', '독수리', '물고기', '나비', '꿀벌',
  '행복', '사랑', '희망', '용기', '우정', '감사', '약속', '추억', '기억', '꿈길', '마음', '생각', '이야기', '웃음', '눈물',
  '빨강', '파랑', '노랑', '초록', '보라', '하양', '검정', '분홍', '주황', '갈색', '쓰레기', '청소', '빨래', '설거지', '정리',
  '꽃밭', '꽃잎', '뿌리', '열매', '씨앗', '흙길', '돌다리', '오솔길', '골목길', '횡단보도', '지하철', '버스', '비행기', '배낭', '지도',
];

export const ENGLISH_WORDS = [
  'ocean', 'river', 'forest', 'train', 'wind', 'apple', 'school', 'friend', 'family', 'travel', 'cloud', 'music', 'bicycle', 'library', 'market',
  'computer', 'keyboard', 'pencil', 'notebook', 'window', 'chair', 'desk', 'mirror', 'clock', 'umbrella', 'hat', 'shoes', 'bag', 'letter', 'photo',
  'spring', 'summer', 'autumn', 'winter', 'snow', 'rainbow', 'sunshine', 'moon', 'star', 'beach', 'walk', 'hiking', 'fishing', 'camping', 'picnic',
  'bread', 'water', 'coffee', 'milk', 'juice', 'kitchen', 'dinner', 'lunch', 'breakfast', 'sugar', 'salt', 'pepper', 'butter', 'cheese', 'honey',
  'puppy', 'kitten', 'rabbit', 'squirrel', 'turtle', 'elephant', 'tiger', 'lion', 'giraffe', 'penguin', 'sparrow', 'eagle', 'fish', 'butterfly', 'bee',
  'happy', 'love', 'hope', 'courage', 'thanks', 'promise', 'memory', 'dream', 'heart', 'idea', 'story', 'smile', 'quiet', 'brave', 'gentle',
  'red', 'blue', 'yellow', 'green', 'purple', 'white', 'black', 'pink', 'orange', 'brown', 'quick', 'jump', 'zebra', 'puzzle', 'jazz',
  'garden', 'flower', 'root', 'fruit', 'seed', 'bridge', 'street', 'subway', 'airplane', 'backpack', 'map', 'village', 'question', 'answer', 'example',
];

interface LongText {
  title: string;
  author: string;
  lines: string[];
}

export const KOREAN_LONG: LongText[] = [
  {
    title: '애국가',
    author: '작사 미상',
    lines: [
      '동해 물과 백두산이 마르고 닳도록',
      '하느님이 보우하사 우리나라 만세',
      '무궁화 삼천리 화려 강산',
      '대한 사람 대한으로 길이 보전하세',
      '남산 위에 저 소나무 철갑을 두른 듯',
      '바람 서리 불변함은 우리 기상일세',
      '가을 하늘 공활한데 높고 구름 없이',
      '밝은 달은 우리 가슴 일편단심일세',
      '이 기상과 이 맘으로 충성을 다하여',
      '괴로우나 즐거우나 나라 사랑하세',
      '무궁화 삼천리 화려 강산',
      '대한 사람 대한으로 길이 보전하세',
    ],
  },
  {
    title: '진달래꽃',
    author: '김소월',
    lines: [
      '나 보기가 역겨워',
      '가실 때에는',
      '말없이 고이 보내 드리우리다',
      '영변에 약산',
      '진달래꽃',
      '아름 따다 가실 길에 뿌리우리다',
      '가시는 걸음걸음',
      '놓인 그 꽃을',
      '사뿐히 즈려밟고 가시옵소서',
      '나 보기가 역겨워',
      '가실 때에는',
      '죽어도 아니 눈물 흘리우리다',
    ],
  },
  {
    title: '엄마야 누나야',
    author: '김소월',
    lines: ['엄마야 누나야 강변 살자', '뜰에는 반짝이는 금모래 빛', '뒷문 밖에는 갈잎의 노래', '엄마야 누나야 강변 살자'],
  },
  {
    title: '서시',
    author: '윤동주',
    lines: [
      '죽는 날까지 하늘을 우러러',
      '한 점 부끄럼이 없기를,',
      '잎새에 이는 바람에도',
      '나는 괴로워했다.',
      '별을 노래하는 마음으로',
      '모든 죽어 가는 것을 사랑해야지',
      '그리고 나한테 주어진 길을',
      '걸어가야겠다.',
      '오늘 밤에도 별이 바람에 스치운다.',
    ],
  },
  {
    title: '님의 침묵',
    author: '한용운',
    lines: [
      '님은 갔습니다. 아아, 사랑하는 나의 님은 갔습니다.',
      '푸른 산빛을 깨치고 단풍나무 숲을 향하여 난 작은 길을 걸어서,',
      '차마 떨치고 갔습니다.',
      '황금의 꽃같이 굳고 빛나던 옛 맹세는 차디찬 티끌이 되어서',
      '한숨의 미풍에 날아갔습니다.',
      '날카로운 첫 키스의 추억은 나의 운명의 지침을 돌려놓고,',
      '뒷걸음쳐서 사라졌습니다.',
      '나는 향기로운 님의 말소리에 귀먹고,',
      '꽃다운 님의 얼굴에 눈멀었습니다.',
      '우리는 만날 때에 떠날 것을 염려하는 것과 같이',
      '떠날 때에 다시 만날 것을 믿습니다.',
      '아아, 님은 갔지마는 나는 님을 보내지 아니하였습니다.',
      '제 곡조를 못 이기는 사랑의 노래는',
      '님의 침묵을 휩싸고 돕니다.',
    ],
  },
  {
    title: '타자 연습 이야기',
    author: 'COMMA',
    lines: [
      '처음 자판을 배울 때는 손가락이 마음대로 움직이지 않아요.',
      '그래도 기본 자리에 손을 올려 두고 천천히 치다 보면',
      '어느새 글쇠를 보지 않아도 손이 먼저 자리를 찾아가요.',
      '빠르게 치려고 서두르기보다 틀리지 않게 치는 것이 중요해요.',
      '정확하게 치는 습관이 붙으면 속도는 자연스럽게 따라와요.',
      '하루에 십 분씩이라도 꾸준히 연습해 보세요.',
      '한 달 뒤에는 지금보다 훨씬 편하게 글을 쓰고 있을 거예요.',
    ],
  },
];

export const ENGLISH_LONG: LongText[] = [
  {
    title: 'Twinkle, Twinkle, Little Star',
    author: 'Jane Taylor',
    lines: [
      'Twinkle, twinkle, little star,',
      'How I wonder what you are!',
      'Up above the world so high,',
      'Like a diamond in the sky.',
      'When the blazing sun is gone,',
      'When he nothing shines upon,',
      'Then you show your little light,',
      'Twinkle, twinkle, all the night.',
    ],
  },
  {
    title: 'Sonnet 18',
    author: 'William Shakespeare',
    lines: [
      "Shall I compare thee to a summer's day?",
      'Thou art more lovely and more temperate:',
      'Rough winds do shake the darling buds of May,',
      "And summer's lease hath all too short a date;",
      'Sometime too hot the eye of heaven shines,',
      'And often is his gold complexion dimm\'d;',
      'And every fair from fair sometime declines,',
      "By chance or nature's changing course untrimm'd;",
      'But thy eternal summer shall not fade,',
      "Nor lose possession of that fair thou ow'st;",
      "Nor shall Death brag thou wander'st in his shade,",
      "When in eternal lines to time thou grow'st:",
      'So long as men can breathe or eyes can see,',
      'So long lives this, and this gives life to thee.',
    ],
  },
  {
    title: 'Gettysburg Address',
    author: 'Abraham Lincoln',
    lines: [
      'Four score and seven years ago our fathers brought forth on this continent,',
      'a new nation, conceived in Liberty,',
      'and dedicated to the proposition that all men are created equal.',
      'Now we are engaged in a great civil war, testing whether that nation,',
      'or any nation so conceived and so dedicated, can long endure.',
      'We are met on a great battle-field of that war.',
      'We have come to dedicate a portion of that field,',
      'as a final resting place for those who here gave their lives',
      'that that nation might live.',
      'It is altogether fitting and proper that we should do this.',
      'But, in a larger sense, we can not dedicate, we can not consecrate,',
      'we can not hallow this ground.',
      'The brave men, living and dead, who struggled here, have consecrated it,',
      'far above our poor power to add or detract.',
      'The world will little note, nor long remember what we say here,',
      'but it can never forget what they did here.',
    ],
  },
  {
    title: 'The Tortoise and the Hare',
    author: 'Aesop (COMMA retelling)',
    lines: [
      'A hare once laughed at a tortoise for being so slow.',
      '"Let us race," said the tortoise, "and we will see who is faster."',
      'The hare agreed, sure that he would win with ease.',
      'He ran far ahead, then lay down under a tree to take a nap.',
      'The tortoise kept walking, one small step after another.',
      'When the hare woke up, the tortoise was almost at the finish line.',
      'The hare ran as fast as he could, but it was too late.',
      'Slow and steady wins the race.',
    ],
  },
];
