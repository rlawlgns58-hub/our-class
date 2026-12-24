// 유치원에서 일어나는 일 모음. 한 줄이 한 상황이다. 어떻게 움직이는지는 아래 toEvent가 맡는다.
//
// 놀림거리가 되지 않게 events.ts 첫머리의 규칙을 그대로 지킨다.
// 몸 실수, 외모·키·먹는 양의 비교, 등수, 따돌림은 넣지 않고, 끼워 달라는 말에는 늘 함께 논다.
import type { Face } from '../kids/body';
import type { Kid, Step } from '../kids/kid';
import type { Line } from '../voice/lines';
import type { SpotKind } from '../world/spots';
import { discard, MOTIONS, TRINKETS, type MotionId, type TrinketId } from '../world/trinkets';
import type { EventDef, Fair, Happening } from './events';
import type { Game } from './game';

type Where = 'in' | 'out' | 'cafe' | 'gym';
/** 물건이 놓이는 곳: 손, 머리, 등, 바닥, 큰 물건 자리, 옆 공중, 하늘 */
type Hang = 'hand' | 'head' | 'back' | 'floor' | 'big' | 'air' | 'sky';
type Thing = [what: TrinketId, hang: Hang, motion?: MotionId];

interface Scene {
  id: string;
  label: string;
  where: Where | 'any' | Where[];
  line: Line;
  /** 풀리는 말. 앞의 셋이 그림 단추로 나온다. */
  solve: string[];
  /** 풀리면서 그 명령도 그대로 하는 것 */
  also?: string[];
  /** 물어본 것이라 무슨 말로 대답해도 풀린다 */
  free?: boolean;
  fair?: Fair;
  anim: string;
  face: Face;
  /** 없으면 선생님 앞으로 온다. 'here'는 근처 빈 곳 */
  at?: 'here' | SpotKind;
  /** 말하기 전에 잠깐 하던 일 */
  first?: [anim: string, secs: number];
  thing?: Thing;
  /** 물건 쪽을 본다 */
  watch?: boolean;
  /** 함께 있는 친구 */
  pal?: { anim: string; face?: Face };
  sound?: 'splash' | 'drop' | 'tada' | 'pop' | 'swish' | 'bell' | 'clap' | 'crash';
  /** 풀렸을 때 */
  ok: Line | '';
  okAnim?: string;
  /** 풀리면서 나타나는 물건 */
  okThing?: Thing;
  /** 동물처럼 돌려보내는 것 */
  leaves?: boolean;
}
/** 같은 답이 어울리는 것끼리 */
const PROUD = ['good', 'best', 'clap', 'pretty', 'congrats', 'love', 'thanks', 'okay', 'yes'];
const SOOTHE = ['okay', 'hug', 'love', 'help', 'no-cry', 'yes'];
const WATCH = ['look', 'let-go', 'careful', 'pretty', 'quiet', 'go-see', 'good', 'yes', 'okay'];
const FAIR = ['wait', 'share', 'yield', 'play-together', 'sorry', 'no-fight', 'okay', 'stop'];
const HELP = ['help', 'okay', 'good', 'yes', 'come-here', 'come-front'];
const ANSWER = ['good', 'yes', 'okay', 'best', 'tell', 'love'];

const s = (id: string, label: string, where: Scene['where'], line: Line, solve: string[], anim: string, face: Face, ok: Line | '', more: Partial<Scene> = {}): Scene => ({ id, label, where, line, solve, anim, face, ok, ...more });

export const SCENES: Scene[] = [
  // ── 등원과 교실 생활 ──
  s('late', '늦잠 자서 늦게 옴', 'in', '늦게 왔어요', ['okay', 'greet', 'sit', 'yes', 'hug', 'come-here'], 'shy', 'shy', '선생님, 안녕하세요!', { okAnim: 'bow', thing: ['bag', 'hand'], also: ['sit'] }),
  s('bye-mom', '엄마에게 손 흔들며 인사', 'in', '엄마 이따 만나', ['okay', 'good', 'hug', 'greet', 'play', 'yes'], 'wave', 'happy', '이제 괜찮아요!', { also: ['play'] }),
  s('new-bag', '새 가방 자랑', 'in', '새 가방', PROUD, 'show', 'proud', '고맙습니다!', { thing: ['bag', 'hand'] }),
  s('new-shoes', '새 신발 자랑', ['in', 'out', 'gym'], '새 신발', PROUD, 'one-leg', 'proud', '헤헤, 고맙습니다!', {}),
  s('shoes-swap', '신발을 거꾸로 신음', ['in', 'out'], '신발 바꿔 신음', [...HELP, 'shoes'], 'putOn', 'puzzled', '해냈다', {}),
  s('zipper', '지퍼가 안 올라감', 'any', '지퍼', ['zip', ...HELP], 'pick', 'puzzled', '고맙습니다!', { anim: 'craftStand' }),
  s('button', '단추를 혼자 잠금', 'any', '단추', PROUD, 'model', 'proud', '헤헤, 고맙습니다!', {}),
  s('wet-sleeve', '소매가 젖음', 'in', '소매 젖음', ['change-clothes', 'help', 'okay', 'tissue', 'wipe', 'dress'], 'armsFront', 'sad', '이제 괜찮아요!', { also: ['change-clothes'], sound: 'splash', okAnim: 'stretch' }),
  s('trash', '쓰레기를 어디에 버리는지 물음', ['in', 'cafe', 'out'], '어디 버려요', ['trash', 'tidy', 'good', 'help', 'okay', 'yes'], 'show', 'puzzled', '다 치웠어요!', { thing: ['carton', 'hand'], okAnim: 'pick' }),
  s('teeth-done', '이를 깨끗이 닦음', 'in', '이 닦았어요', PROUD, 'tada', 'proud', '헤헤, 고맙습니다!', { first: ['brush', 2.4] }),
  s('helper', '오늘의 도우미', 'any', '오늘은 도우미', ['good', 'fighting', 'best', 'clap', 'thanks', 'okay', 'yes'], 'model', 'proud', '야호!', {}),
  s('tidy-help', '정리를 돕겠다고 함', 'in', '정리 도울까요', ['tidy', 'thanks', 'yes', 'good', 'help', 'okay'], 'show', 'happy', '네, 정리할게요!', { also: ['tidy'] }),
  s('thirsty', '목이 마름', 'any', '목말라요', ['water', 'yes', 'okay', 'help'], 'sad', 'sad', '시원해', { also: ['water'], okAnim: 'drink' }),
  s('hungry', '배가 고픔', 'in', '배고파요', ['snack', 'lunch', 'okay', 'yes', 'wait'], 'sad', 'sad', '와, 간식이다!', { also: ['snack', 'lunch'] }),
  s('tummy', '배가 살살 아픔', ['in', 'cafe', 'gym'], '배 아파요', ['hug', 'okay', 'help', 'toilet', 'lie', 'sit', 'water', 'no-cry'], 'tummy', 'sad', '이제 괜찮아요!', { also: ['toilet', 'lie', 'sit'] }),
  s('band', '손가락을 다침', 'any', '손가락 호', ['band', 'okay', 'hug', 'help', 'no-cry', 'love'], 'show', 'sad', '이제 괜찮아요!', { okThing: ['bandage', 'hand'], okAnim: 'show' }),
  s('hiccup', '딸꾹질이 안 멈춤', 'any', '딸꾹질', ['water', 'okay', 'help', 'hug'], 'hiccup', 'surprised', '시원해', { okAnim: 'drink' }),
  s('sock', '양말이 자꾸 내려감', ['in', 'gym'], '양말', [...HELP, 'dress'], 'putOn', 'puzzled', '고맙습니다!', {}),
  s('dream', '무서운 꿈 이야기', 'in', '무서운 꿈', SOOTHE, 'sad', 'sad', '이제 안 무서워', { okAnim: 'hug' }),
  s('thunder', '천둥소리에 놀람', 'in', '천둥', SOOTHE, 'duck', 'sad', '이제 안 무서워', { pal: { anim: 'duck', face: 'sad' }, sound: 'crash', okAnim: 'hug' }),
  s('nervous', '떨린다고 함', ['gym', 'in'], '떨려요', ['fighting', 'okay', 'hug', 'good', 'best', 'love', 'yes'], 'shy', 'shy', '이제 안 무서워', { okAnim: 'cheer' }),

  // ── 마음과 이야기 ──
  s('tooth', '이가 흔들림', 'any', '이가 흔들', ['okay', 'best', 'good', 'congrats', 'look', 'yes', 'help'], 'think', 'surprised', '이제 안 무서워', {}),
  s('sibling', '동생이 생김', 'any', '동생', ['congrats', 'good', 'best', 'clap', 'love', 'pretty', 'okay', 'yes'], 'tada', 'proud', '헤헤, 고맙습니다!', { thing: ['dolls', 'hand'], anim: 'show' }),
  s('grandma', '할머니 집에 다녀온 이야기', 'any', '할머니 집', ANSWER, 'talk', 'joy', '재미있었다!', { free: true }),
  s('love-you', '선생님이 좋다고 함', 'any', '선생님 제일', ['love', 'thanks', 'hug', 'best', 'good', 'okay', 'yes'], 'hug', 'happy', '저도 사랑해요!', {}),
  s('letter', '선생님께 편지', 'in', '편지', ['thanks', 'love', 'best', 'good', 'pretty', 'hug', 'okay'], 'show', 'happy', '저도 사랑해요!', { thing: ['letter', 'hand'] }),
  s('why-sky', '하늘이 왜 파란지 물음', ['in', 'out'], '하늘은 왜', ANSWER, 'point', 'puzzled', '아하', { free: true }),
  s('dino-ask', '공룡이 무엇을 먹는지 물음', 'any', '공룡은 뭐', ANSWER, 'show', 'puzzled', '아하', { free: true, thing: ['dino', 'hand'] }),
  s('teacher-ask', '선생님은 뭐를 좋아하는지 물음', 'any', '선생님은 뭐', ANSWER, 'think', 'puzzled', '아하', { free: true }),
  s('riddle', '수수께끼', 'any', '수수께끼', ['bunny', ...ANSWER], 'bunny', 'joy', '딩동댕', { free: true }),
  s('picnic', '소풍이 언제인지 물음', 'any', '소풍', ['yes', 'wait', 'okay', 'go-out', 'good', 'tell'], 'cheer', 'joy', '와, 신난다!', { free: true, also: ['go-out'] }),
  s('friend-helped', '친구를 칭찬함', 'any', '친구 칭찬', ['good', 'best', 'thanks', 'clap', 'love', 'okay', 'yes'], 'talk', 'happy', '좋아!', { pal: { anim: 'shy', face: 'shy' }, okAnim: 'hug' }),
  s('say-sorry', '사과하고 싶어 함', 'any', '사과하고 싶어', ['sorry', 'good', 'okay', 'hug', 'help', 'yes', 'hold-hands'], 'sad', 'sad', '미안해', { pal: { anim: 'stand' }, okAnim: 'sorry' }),
  s('join-in', '같이 놀고 싶어 함', 'any', '끼워 줘', ['play-together', 'hold-hands', 'yes', 'okay', 'play', 'good', 'share'], 'shy', 'shy', '같이 놀자!', { pal: { anim: 'build', face: 'happy' }, also: ['play-together'] }),
  s('line-first', '줄 순서로 다툼', 'any', '먼저 줄', FAIR, 'talk', 'puzzled', '번갈아', { pal: { anim: 'think', face: 'puzzled' }, fair: 'fight' }),
  s('one-chair', '한 자리에 둘이 앉으려 함', 'in', '의자 하나', FAIR, 'point', 'puzzled', '너 먼저 해', { pal: { anim: 'sit', face: 'puzzled' }, fair: 'fight' }),
  s('same-book', '책을 같이 보자고 함', 'in', '같이 보자', ['share', 'play-together', 'yield', 'look', 'good', 'okay', 'yes'], 'point', 'happy', '같이 나눠 쓰자', { pal: { anim: 'read', face: 'happy' }, okAnim: 'read' }),

  // ── 교실 놀이와 만들기 ──
  s('lost-crayon', '크레파스를 찾음', 'in', '크레파스 없음', ['find', 'help', 'okay', 'share', 'yes'], 'think', 'puzzled', '찾았다 여기', { okThing: ['crayon', 'hand'], okAnim: 'show' }),
  s('broken-crayon', '크레파스가 부러짐', 'in', '크레파스 뚝', ['okay', 'help', 'share', 'hug', 'no-cry', 'yes'], 'show', 'sad', '네, 괜찮아요!', { thing: ['crayonBroken', 'hand'], sound: 'drop' }),
  s('lost-bunny', '토끼 인형을 찾음', 'in', '토끼 인형', ['find', 'help', 'okay', 'no-cry', 'hug', 'yes'], 'sad', 'sad', '찾았다 여기', { okThing: ['bunny', 'hand'], okAnim: 'show', fair: 'cry' }),
  s('paint-hands', '손에 물감이 묻음', 'in', '물감 손', ['wash-hands', 'okay', 'wipe', 'tissue', 'help'], 'armsFront', 'surprised', '깨끗해졌어요!', { also: ['wash-hands'], okAnim: 'wash', at: 'front', first: ['draw', 2] }),
  s('glue', '손에 풀이 붙음', 'in', '풀 손', ['wash-hands', 'help', 'okay', 'wipe', 'tissue'], 'glue', 'surprised', '깨끗해졌어요!', { also: ['wash-hands'] }),
  s('scissors', '가위질이 어려움', 'in', '가위질', [...HELP, 'fighting', 'careful'], 'show', 'puzzled', '해냈다', { thing: ['cutout', 'hand'] }),
  s('paper-plane', '종이비행기를 날림', ['in', 'gym', 'out'], '종이비행기', ['good', 'best', 'look', 'clap', 'play-together', 'fighting', 'yes', 'okay'], 'point', 'joy', '더 할래요', { at: 'here', thing: ['paperPlane', 'air', 'glide'], sound: 'swish', watch: true }),
  s('king', '종이 왕관을 씀', 'in', '임금님', PROUD, 'model', 'proud', '헤헤, 고맙습니다!', { thing: ['crown', 'head'], okAnim: 'bow' }),
  s('wrote-name', '이름을 혼자 씀', 'in', '이름 썼어요', PROUD, 'show', 'proud', '야호!', { thing: ['name', 'hand'] }),
  s('puzzle', '퍼즐 조각이 없어짐', 'in', '퍼즐', ['find', 'help', 'okay', 'play-together', 'yes'], 'crouch', 'puzzled', '찾았다 여기', { at: 'here', thing: ['puzzle', 'floor'], watch: true, okThing: ['piece', 'hand'], okAnim: 'show' }),
  s('robot', '로봇을 만듦', 'in', '로봇', PROUD, 'tada', 'proud', '고맙습니다!', { at: 'here', thing: ['robot', 'floor'] }),
  s('train', '기찻길을 이음', 'in', '기찻길', ['good', 'best', 'look', 'play-together', 'clap', 'pretty', 'okay', 'yes'], 'crouch', 'joy', '더 할래요', { at: 'here', thing: ['train', 'big', 'loop'], watch: true, pal: { anim: 'crouch', face: 'joy' }, okAnim: 'cheer' }),
  s('tall-tower', '둘이 높은 탑을 쌓음', 'in', '높은 탑', [...PROUD, 'photo'], 'tada', 'proud', '야호!', { at: 'here', thing: ['tower', 'floor'], pal: { anim: 'clap', face: 'joy' }, also: ['photo'] }),
  s('shop', '가게놀이', ['in', 'out'], '가게놀이', ['thanks', ...ANSWER], 'stallKeeper', 'joy', '고맙습니다!', { free: true, at: 'here', thing: ['stall', 'big'], pal: { anim: 'talk', face: 'happy' } }),
  s('doctor', '병원놀이', 'in', '병원놀이', ['okay', 'thanks', 'good', 'yes', 'help', 'band', 'tell'], 'show', 'happy', '이제 괜찮아요!', { free: true, thing: ['doctorBag', 'floor'], pal: { anim: 'tummy', face: 'sad' }, at: 'here' }),
  s('delivery', '짜장면 배달 놀이', 'any', '배달', ['thanks', 'yes', 'good', 'best', 'okay', 'share'], 'show', 'joy', '고맙습니다!', { thing: ['bowls', 'hand'], sound: 'bell' }),
  s('phone', '전화 놀이', 'in', '전화', ['greet', ...ANSWER], 'phone', 'happy', '좋아!', { free: true, thing: ['phone', 'head'], sound: 'bell', okAnim: 'phone' }),
  s('baby', '인형을 재움', 'in', '아기 재우기', ['quiet', 'sing', 'okay', 'good', 'pretty', 'love', 'yes'], 'hug', 'happy', '좋아!', { thing: ['doll', 'hand'], okAnim: 'shh' }),
  s('hero', '영웅 놀이', 'any', '영웅', ['thanks', 'best', 'help', 'good', 'fighting', 'clap', 'yes', 'okay'], 'hero', 'proud', '내가 도와줄게!', { thing: ['cape', 'back'], sound: 'tada' }),
  s('rocket', '우주선 놀이', ['in', 'out', 'gym'], '우주선', ['fighting', 'good', 'best', 'yes', 'count', 'clap', 'okay', 'play-together'], 'cheer', 'joy', '야호!', { at: 'here', thing: ['rocket', 'big', 'launch'], sound: 'tada' }),
  s('dino-roar', '공룡 흉내', 'any', '공룡 흉내', ['best', 'good', 'pretty', 'mimic', 'clap', 'okay', 'stop', 'quiet'], 'lion', 'proud', '헤헤, 고맙습니다!', {}),
  s('song', '둘이 노래를 들려줌', 'any', '노래 들어 보세요', ['clap', 'sing', 'good', 'best', 'pretty', 'love', 'yes', 'okay'], 'sing', 'joy', '고맙습니다!', { pal: { anim: 'sing', face: 'joy' }, okAnim: 'bow', also: ['sing'] }),
  s('new-dance', '새로 배운 춤', 'any', '춤 배웠어요', ['dance', 'clap', 'best', 'good', 'pretty', 'mimic', 'yes', 'okay'], 'move:hips', 'joy', '야호!', { also: ['dance'], okAnim: 'tada' }),
  s('balance', '한 발로 서기', 'any', '한 발 서기', PROUD, 'balanceStand', 'proud', '야호!', {}),
  s('magic', '마술 쇼', 'any', '마술', ['clap', 'best', 'good', 'look', 'pretty', 'yes', 'okay'], 'tada', 'proud', '짠!', { okThing: ['flowers', 'hand'], okAnim: 'show', sound: 'swish' }),
  s('read-me', '책을 읽어 달라고 함', 'in', '책 읽어 주세요', ['story', 'yes', 'book', 'okay', 'wait', 'love'], 'show', 'joy', '옛날이야기다', { thing: ['storybook', 'hand'], also: ['story', 'book'] }),
  s('want-music', '노래를 틀어 달라고 함', 'any', '노래 틀어 주세요', ['music-on', 'dance', 'yes', 'sing', 'okay', 'wait'], 'cheer', 'joy', '와, 신난다!', { also: ['music-on', 'dance', 'sing'] }),
  s('take-photo', '사진을 찍어 달라고 함', 'any', '사진 찍어 주세요', ['photo', 'yes', 'pretty', 'good', 'okay', 'wait'], 'peace', 'joy', '고맙습니다!', { pal: { anim: 'peace', face: 'joy' }, also: ['photo'], okAnim: 'peace' }),

  // ── 교실의 자연 ──
  s('ladybug', '교실에 무당벌레가 옴', ['in', 'out'], '무당벌레', WATCH, 'crouch', 'surprised', '잘 가', { at: 'here', thing: ['ladybug', 'floor', 'crawl'], watch: true, pal: { anim: 'crouch', face: 'surprised' }, leaves: true }),
  s('bee', '벌이 들어옴', ['in', 'cafe'], '벌', ['careful', 'okay', 'let-go', 'stop', 'quiet', 'open', 'help', 'come-here'], 'stand', 'surprised', '잘 가', { thing: ['bee', 'air', 'buzz'], leaves: true }),
  s('sprout', '새싹이 나옴', 'in', '새싹', ['look', 'flower', 'pretty', 'best', 'good', 'love', 'okay'], 'crouch', 'surprised', '쑥쑥 자라라', { at: 'here', thing: ['pot', 'floor'], watch: true, also: ['flower'] }),
  s('thirsty-flower', '꽃이 목말라 보임', 'in', '꽃 목말라', ['flower', 'water', 'yes', 'good', 'okay', 'help'], 'point', 'sad', '쑥쑥 자라라', { also: ['flower'], okAnim: 'pour' }),
  s('goldfish', '물고기를 봄', 'in', '물고기', ['look', 'pretty', 'greet', 'good', 'careful', 'love', 'yes', 'okay'], 'crouch', 'surprised', '좋아!', { at: 'here', thing: ['fishbowl', 'floor', 'swim'], watch: true, okAnim: 'wave' }),
  s('fire-truck', '소방차 소리가 들림', 'in', '소방차', ['go-see', 'look', 'okay', 'yes', 'good'], 'point', 'surprised', '야호!', { also: ['go-see'], sound: 'bell' }),

  // ── 바깥놀이 ──
  s('flower-gift', '꽃을 선물함', 'out', '꽃 선물', ['thanks', 'pretty', 'love', 'best', 'good', 'hug', 'okay'], 'show', 'happy', '저도 사랑해요!', { thing: ['flowers', 'hand'] }),
  s('ants', '개미 줄을 봄', 'out', '개미', WATCH, 'crouch', 'surprised', '잘 가', { at: 'here', thing: ['ants', 'floor', 'march'], watch: true, pal: { anim: 'crouch', face: 'joy' } }),
  s('snail', '달팽이를 봄', 'out', '달팽이', WATCH, 'crouch', 'surprised', '잘 가', { at: 'here', thing: ['snail', 'floor', 'crawl'], watch: true, leaves: true }),
  s('cat', '고양이가 놀러 옴', 'out', '야옹이', ['look', 'greet', 'careful', 'quiet', 'let-go', 'pretty', 'love', 'okay', 'yes'], 'crouch', 'joy', '잘 가', { at: 'here', thing: ['cat', 'floor', 'prowl'], watch: true, leaves: true }),
  s('bird', '새가 노래함', 'out', '새', ['quiet', ...WATCH, 'sing'], 'crouch', 'joy', '잘 가', { at: 'here', thing: ['bird', 'floor', 'hop'], watch: true, leaves: true }),
  s('worm', '지렁이를 봄', 'out', '지렁이', WATCH, 'crouch', 'surprised', '잘 가', { at: 'here', thing: ['worm', 'floor', 'wriggle'], watch: true, leaves: true }),
  s('dragonfly', '머리에 잠자리가 앉음', 'out', '잠자리', ['quiet', ...WATCH, 'stop'], 'stand', 'surprised', '잘 가', { thing: ['dragonfly', 'head', 'perch'], leaves: true }),
  s('leaf', '빨간 나뭇잎을 주움', 'out', '나뭇잎', ['pretty', ...PROUD, 'look'], 'show', 'joy', '고맙습니다!', { thing: ['leaf', 'hand'] }),
  s('acorn', '도토리를 찾음', 'out', '도토리', ['best', ...PROUD, 'look', 'let-go'], 'show', 'joy', '야호!', { thing: ['acorn', 'hand'] }),
  s('pebble', '예쁜 돌멩이를 찾음', 'out', '돌멩이', ['pretty', ...PROUD, 'look'], 'show', 'proud', '헤헤, 고맙습니다!', { thing: ['gem', 'hand'] }),
  s('puddle', '물웅덩이에서 첨벙', 'out', '물웅덩이', ['careful', 'play', 'stop', 'good', 'okay', 'play-together', 'come-here'], 'jump', 'joy', '재미있었다!', { at: 'here', thing: ['water', 'floor', 'ripple'], sound: 'splash' }),
  s('rainbow', '무지개가 뜸', 'out', '무지개', ['look', 'pretty', 'go-see', 'good', 'love', 'photo', 'yes', 'okay'], 'point', 'surprised', '야호!', { thing: ['rainbow', 'sky'], watch: true, pal: { anim: 'cheer', face: 'joy' }, also: ['photo'] }),
  s('cloud', '토끼 모양 구름을 봄', 'out', '구름', ['look', 'pretty', 'good', 'yes', 'okay', 'best', 'bunny'], 'point', 'puzzled', '좋아!', { free: true, at: 'here', thing: ['cloudBunny', 'sky', 'drift'], watch: true }),
  s('shadow', '그림자가 따라옴', 'out', '그림자', ['okay', 'look', 'play-together', 'good', 'dance', 'yes'], 'point', 'puzzled', '아하', { free: true, okAnim: 'wave', also: ['dance'] }),
  s('windy-hat', '모자가 바람에 날아감', 'out', '날아간 모자', ['help', 'find', 'okay', 'laps', 'yes'], 'point', 'surprised', '고맙습니다!', { at: 'here', thing: ['hat', 'floor', 'blow'], watch: true, sound: 'swish', okThing: ['hat', 'hand'], okAnim: 'show' }),
  s('sandcastle', '모래성을 만듦', 'out', '모래성', PROUD, 'tada', 'proud', '야호!', { at: 'here', thing: ['castle', 'floor'], first: ['sandplay', 1.6] }),
  s('treasure', '보물 상자를 찾음', 'out', '보물', ['best', 'open', 'share', 'look', 'good', 'pretty', 'clap', 'okay', 'yes'], 'tada', 'surprised', '같이 나눠 쓰자', { at: 'here', thing: ['chest', 'floor'], sound: 'tada', first: ['sandplay', 1.6] }),
  s('one-shovel', '삽 하나를 둘이 쓰고 싶어 함', 'out', '삽 같이', FAIR, 'give', 'puzzled', '번갈아', { at: 'here', pal: { anim: 'show', face: 'puzzled' }, thing: ['shovel', 'floor'], fair: 'fight' }),
  s('swing-turn', '그네 차례를 기다림', 'out', '그네 차례', ['wait', 'swing', 'yield', 'okay', 'yes', 'share'], 'think', 'puzzled', '네, 괜찮아요!', { also: ['swing'] }),
  s('slide-scared', '미끄럼틀이 무서움', 'out', '미끄럼틀 무서움', ['okay', 'fighting', 'help', 'hold-hands', 'slide', 'hug', 'no-cry', 'yes'], 'shy', 'sad', '이제 안 무서워', { also: ['slide'] }),
  s('sand-shoes', '신발에 모래가 들어감', 'out', '신발 모래', [...HELP, 'shoes'], 'putOn', 'puzzled', '시원해', {}),
  s('ball-tree', '공이 나무에 걸림', 'out', '나무에 걸린 공', ['help', 'okay', 'find', 'fighting', 'no-cry', 'yes'], 'point', 'sad', '고맙습니다!', { okThing: ['ball', 'hand'], okAnim: 'show' }),
  s('seed', '씨앗을 심고 싶어 함', 'out', '씨앗', ['plant', 'yes', 'good', 'help', 'okay', 'water', 'flower'], 'show', 'joy', '쑥쑥 자라라', { at: 'here', okThing: ['sprout', 'floor', 'grow'], okAnim: 'crouch', thing: ['acorn', 'hand'] }),
  s('tired', '다리가 아파 쉬고 싶어 함', ['out', 'gym'], '다리 아파요', ['sit', 'okay', 'water', 'help', 'hug', 'yes'], 'sad', 'sad', '네, 괜찮아요!', { also: ['sit', 'water'], okAnim: 'sit' }),
  s('hot', '더워서 땀이 남', ['out', 'gym'], '더워요', ['water', 'sit', 'okay', 'go-in', 'wipe', 'tissue', 'yes'], 'sad', 'sad', '시원해', { also: ['water', 'sit', 'go-in'], okAnim: 'drink' }),
  s('cold-hands', '손이 시림', 'out', '손 시려요', ['hold-hands', 'hug', 'go-in', 'okay', 'help', 'love'], 'glue', 'sad', '이제 괜찮아요!', { also: ['go-in'], okAnim: 'hug' }),
  s('mosquito', '모기에 물림', 'out', '모기', ['band', 'okay', 'help', 'no-cry', 'hug'], 'show', 'sad', '고맙습니다!', { okThing: ['bandage', 'hand'], okAnim: 'show' }),
  s('kite', '연을 날림', 'out', '연', ['best', 'good', 'look', 'clap', 'careful', 'pretty', 'yes', 'okay'], 'lift', 'joy', '야호!', { at: 'here', thing: ['kite', 'air', 'soar'], watch: true }),
  s('bubble', '비눗방울 놀이', ['out', 'gym', 'in'], '비눗방울', ['pretty', 'good', 'look', 'play-together', 'clap', 'best', 'yes', 'okay'], 'cheer', 'joy', '더 할래요', { at: 'here', thing: ['bubbles', 'floor', 'bubbles'], sound: 'pop', pal: { anim: 'cheer', face: 'joy' } }),
  s('pinwheel', '바람개비를 돌림', 'out', '바람개비', ['pretty', 'good', 'laps', 'best', 'look', 'yes', 'okay'], 'show', 'joy', '재미있었다!', { thing: ['pinwheel', 'hand', 'spin'] }),
  s('airplane', '비행기가 지나감', 'out', '비행기 지나가요', ['look', 'greet', 'go-see', 'good', 'best', 'yes', 'okay'], 'point', 'surprised', '잘 가', { at: 'here', thing: ['jet', 'sky', 'cross'], watch: true, okAnim: 'wave' }),

  // ── 급식실 ──
  s('spoon', '숟가락을 떨어뜨림', 'cafe', '숟가락', ['okay', 'help', 'wash-hands', 'wipe', 'yes', 'no-cry'], 'sad', 'sad', '고맙습니다!', { thing: ['spoon', 'floor'], sound: 'drop', okAnim: 'pick' }),
  s('spicy', '매워서 물을 찾음', 'cafe', '매워요', ['water', 'okay', 'help', 'yes'], 'hop', 'surprised', '시원해', { also: ['water'], okAnim: 'drink' }),
  s('milk', '우유가 안 열림', ['cafe', 'in'], '우유 안 열려', ['open', ...HELP], 'show', 'puzzled', '고맙습니다!', { thing: ['milk', 'hand'] }),
  s('hot-soup', '국이 뜨거움', 'cafe', '국 뜨거워', ['careful', 'wait', 'okay', 'help', 'water', 'yes'], 'show', 'surprised', '네, 괜찮아요!', { thing: ['soup', 'hand'] }),
  s('chopsticks', '젓가락질에 성공함', 'cafe', '젓가락 성공', PROUD, 'show', 'proud', '야호!', { thing: ['chopsticks', 'hand'] }),
  s('menu', '내일 급식을 물음', 'cafe', '내일 메뉴', ANSWER, 'think', 'puzzled', '좋아!', { free: true }),
  s('carrot', '당근을 먹어 보겠다고 함', 'cafe', '채소 도전', ['good', 'best', 'fighting', 'clap', 'yes', 'okay', 'chew'], 'show', 'proud', '해냈다', { thing: ['carrot', 'hand'] }),

  // ── 강당 ──
  s('can-i', '할 수 있을지 걱정함', ['gym', 'out'], '저도 할까', ['fighting', 'okay', 'good', 'help', 'best', 'yes', 'hug'], 'shy', 'shy', '해냈다', { okAnim: 'jump' }),
  s('ball-away', '공이 굴러감', ['gym', 'out'], '데굴데굴 공', ['help', 'find', 'okay', 'laps', 'yes', 'ball'], 'point', 'surprised', '찾았다 여기', { at: 'here', thing: ['ball', 'floor', 'roll'], watch: true, okThing: ['ball', 'hand'], okAnim: 'show', also: ['ball'] }),
  s('echo', '소리가 울려서 신기해함', 'gym', '메아리', ANSWER, 'handHead', 'joy', '야호!', { free: true, okAnim: 'cheer' }),
  s('stage-song', '무대에서 노래하고 싶어 함', 'gym', '무대 노래', ['stage', 'sing', 'yes', 'clap', 'good', 'fighting', 'okay'], 'handUp', 'joy', '고맙습니다!', { also: ['stage'], okAnim: 'sing' }),
  s('first-rope', '줄넘기에 성공함', ['gym', 'out'], '줄넘기 성공', PROUD, 'jack', 'joy', '더 할래요', {}),
];

/** 바로 시켜서 볼 수 있는 상황. 명령 이름과 상황 이름 */
export const ON_CALL: Record<string, string> = { bubble: 'bubble', kite: 'kite', plant: 'seed', shop: 'shop', doctor: 'doctor', magic: 'magic', riddle: 'riddle', rocket: 'rocket', 'paper-plane': 'paper-plane' };

export const LONG = 90;
/** 물건이 놓인 곳에 따라 선생님이 보는 높이 */
const AIM: Record<Hang, number> = { hand: 0.62, head: 0.75, back: 0.66, floor: 0.36, big: 0.5, air: 1.05, sky: 1.5 };
const ends = (a: number) => [Math.sin(a), Math.cos(a)] as const;

/** 선생님 눈에 잘 띄는 빈 곳 */
function inView(g: Game, k: Kid, room: number) {
  const d = g.director;
  for (const far of [2.7, 3.2, 2.2, 3.8]) for (const turn of [0, 0.3, -0.3, 0.6, -0.6]) {
    const [sx, cz] = ends(d.yaw + turn);
    const p = { x: d.x + sx * far, z: d.z + cz * far };
    const roomy = [[0, 0], [room * 0.7, 0], [-room * 0.7, 0], [0, room * 0.6]].every(([x, z]) => k.area.grid.free(p.x + x, p.z + z));
    if (roomy && g.kids.every((o) => o === k || o.hidden || o.area !== k.area || o.distance(p) > room)) return p;
  }
  return g.open(k, room);
}

function hang(g: Game, h: Happening, k: Kid, [what, how, motion = 'still']: Thing) {
  const o = TRINKETS[what]();
  h.props.push(o);
  if (how === 'hand') { o.position.set(0, 0.58, 0.35); k.body.root.add(o); }
  else if (how === 'head') { if (what === 'phone') { o.position.set(-0.33, 0.12, 0.22); o.rotation.set(0, -0.8, 0.2); } else if (what === 'dragonfly') { o.position.set(0.04, 0.6, 0.06); o.rotation.y = 0.5; } k.body.joints.head.add(o); }
  else if (how === 'back') k.body.joints.spine.add(o);
  else if (how === 'sky') {
    // 아이 너머 하늘에 띄운다. 선생님 쪽을 본다.
    const d = g.director, a = Math.atan2(k.x - d.x, k.z - d.z), side = what === 'rainbow' ? 0 : 0.2, far = what === 'rainbow' ? 13 : 12;
    if (what === 'jet') o.scale.setScalar(1.5);
    const [sx, cz] = ends(a + side);
    o.position.set(d.x + sx * far, what === 'rainbow' ? 0.6 : 4.4, d.z + cz * far);
    o.rotation.y = a + side + Math.PI;
    o.userData.side = o.rotation.y;
    k.area.group.add(o);
  } else {
    const far = how === 'big' ? 1 : how === 'air' ? 0.45 : 0.62;
    const [sx, cz] = ends(sideOf(g, h, k));
    o.position.set(k.x + sx * far, how === 'air' ? 1.25 : what === 'ball' ? 0.14 : 0, k.z + cz * far);
    if (motion === 'still' || motion === 'launch' || motion === 'loop') o.rotation.y = g.director.facing(k);
    k.area.group.add(o);
  }
  o.userData.home = o.position.clone();
  o.userData.motion = motion;
  o.userData.born = h.t;
  if (how === 'air') o.userData.home.y = motion === 'soar' ? 1.75 : 1.25;
  return o;
}
/** 물건이 놓인 쪽. 아이와 선생님 사이를 살짝 비켜, 아이 얼굴과 물건이 함께 보인다. 친구가 옆에 있으면 둘 사이 앞쪽 */
const sideOf = (g: Game, h: Happening, k: Kid) => g.director.facing(k) + (h.kids.length > 1 ? 0.55 : 0.95);

/** 상황 한 줄을 돌발상황 하나로 만든다. */
export function toEvent(c: Scene): EventDef {
  const love = c.solve.includes('love');
  return {
    id: c.id, label: c.label, count: c.pal ? 2 : 1, where: c.where, solve: c.solve, alsoDo: c.also, fair: c.fair, free: c.free, extra: true,
    begin(g, h) {
      const [k, pal] = h.kids;
      const near = c.at === 'here' || !!pal;
      const p = near ? inView(g, k, pal ? 1.15 : 0.95) : null;
      // 둘이면 선생님이 보기에 나란히 선다.
      const [rx, rz] = p ? ends(Math.atan2(g.director.x - p.x, g.director.z - p.z) + Math.PI / 2) : [0, 0];
      const beside = (s: number) => (p ? { x: p.x + rx * s, z: p.z + rz * s } : null);
      const go: Step = near ? { go: { ...(pal ? beside(-0.4)! : p!), yaw: 0 }, run: true } : { go: () => g.claim(k, c.at && c.at !== 'here' ? c.at : 'front'), run: true };
      const toward = (o: Kid) => () => ({ yaw: c.watch ? sideOf(g, h, o) - (c.thing?.[1] === 'sky' ? -0.4 : 0.3) : 0 });
      const steps: Step[] = [go];
      if (c.first) steps.push({ anim: c.first[0], secs: c.first[1], face: 'happy', yaw: 0 });
      steps.push({
        anim: c.anim, secs: LONG, face: c.face, say: c.line, yaw: 0, ...(c.watch ? { ride: toward(k) } : {}),
        start: () => { if (c.thing) hang(g, h, k, c.thing); if (c.sound) g.sound.effect(c.sound); k.attention = c.watch ? 0 : 9; g.director.notice(h.kids, AIM[c.thing?.[1] ?? 'hand']); g.ui.offer(h.kids[0], c.solve.slice(0, 3)); },
      });
      k.order(steps, 'event');
      if (pal) pal.order([{ go: { ...beside(0.4)!, yaw: 0 }, run: true }, { anim: c.pal!.anim, secs: LONG, face: c.pal!.face ?? 'calm', yaw: 0, start: () => { pal.lookAt = k; }, ...(c.watch ? { ride: () => ({ yaw: g.director.facing(pal) - 0.5 }) } : {}) }], 'event');
    },
    tick(_g, h) { for (const o of h.props) MOTIONS[(o.userData.motion ?? 'still') as MotionId](o, h.t - (o.userData.born ?? 0)); },
    good(g, h, by) {
      const [k, pal] = h.kids;
      if (love) g.hearts(k);
      if (c.also?.includes(by)) return;
      const first = h.props[0];
      if (c.okThing && first) { first.visible = false; }
      const holds = !!c.okThing && c.okThing[1] === 'hand';
      const kept = c.thing?.[1] === 'hand' && !c.okThing;
      const anim = c.okAnim ?? (kept ? 'show' : 'cheer');
      const swap = () => { if (c.okThing) hang(g, h, k, c.okThing); };
      const steps: Step[] = [];
      if (holds) steps.push({ anim: 'pick', secs: 0.9, face: 'happy' });
      steps.push({ anim, secs: 3, face: anim === 'sorry' ? 'shy' : 'joy', yaw: 0, say: c.ok || undefined, start: swap });
      if (c.leaves && first) g.fadeProp(first, 3);
      k.order(steps, 'event');
      if (pal) pal.order([{ anim: anim === 'sorry' ? 'hug' : 'cheer', secs: 3, face: 'joy', yaw: 0 }], 'event');
    },
    keep: (by) => (by && !c.also?.includes(by) ? (c.okThing?.[1] === 'hand' ? 3.9 : 3) : 0),
    drop: discard,
  };
}
