// 알아듣는 명령 표. 새 명령은 여기에 한 줄을 더한다.
// match는 띄어쓰기를 없앤 글에서 찾는다. 겹치면 더 긴 쪽을 고른다.

import type { Face } from '../kids/body';
import type { Line } from '../voice/lines';
import type { SpotKind } from '../world/spots';

export interface Action {
  id: string;
  /** 대표로 보여 줄 말 */
  say: string;
  group: string;
  match: RegExp;
  /** 따르지 않는 말 */
  refuse?: boolean;
}

const a = (group: string, id: string, say: string, match: RegExp): Action => ({ id, say, group, match });

export const ACTIONS: Action[] = [
  a('자세', 'sit', '앉아', /(?:제?자리에|의자에|바닥에|매트에)?(?:앉[아어자으을고지기]|안자|안저|안즈)/),
  a('자세', 'stand', '일어나', /일어[나서]|이러나|이러서/),
  a('자세', 'hand-up', '손 들어', /손을?(?:번쩍)?(?:들|드러)/),
  a('자세', 'hand-down', '손 내려', /손을?내[려리]/),
  a('자세', 'hand-head', '손 머리', /손을?머리|머리에손/),
  a('자세', 'lie', '누워', /누워|누우|눕/),
  a('자세', 'line-up', '줄 서', /줄을?[서스섭]/),
  a('자세', 'attention', '차렷', /차렷|차려|인사/),

  a('이동', 'come-front', '앞으로 나와', /앞(?:으로|에)?(?:나와|나오|나가|와|오)|나와|나오[세자너렴]/),
  a('이동', 'come-here', '이리 와', /이리로?[와오]|일루와|여기로?[와오]|선생님한테[와오]/),
  a('이동', 'go-seat', '자리로 돌아가', /제?자리[로에]?(?:돌아[가와]|가)|제자리/),
  a('이동', 'gather-mat', '매트에 모여', /매트[에로]?(?:모[여이]|와|가|오)|모여|모이/),
  a('이동', 'go-out', '밖에 나가자', /(?:밖|바깥)(?:에|으로)?(?:나[가와오]|가)|바깥놀이|나가자|나가서/),
  a('이동', 'go-in', '교실로 들어가자', /(?:교실|안)(?:로|으로|에)?(?:들어[가와오]|가자)|들어가자/),

  a('놀이', 'play', '놀아', /놀[아자까고지래렴]|노라/),
  a('놀이', 'blocks', '블록 해', /(?:블[록럭]|불록)(?:놀이)?[을를]?(?:해|하|쌓|만들|놀|가지고놀)[아자고]?/),
  a('놀이', 'house', '소꿉놀이 해', /소[꿉꼽](?:놀이|장난)?[을를]?[해하]?/),
  a('놀이', 'book', '책 봐', /책을?[봐보읽]/),
  a('놀이', 'draw', '그림 그려', /그림을?그[려리]|그려|색칠/),
  a('놀이', 'slide', '미끄럼틀 타', /미끄럼틀?을?[타탈]?/),

  a('춤·노래', 'dance', '춤춰', /춤을?[춰추쳐처출]|춤/),
  a('춤·노래', 'dance-rabbit', '토끼 춤 춰', /토끼춤?을?[춰추쳐]?/),
  a('춤·노래', 'dance-robot', '로봇 춤 춰', /로[봇보]트?춤?을?[춰추쳐]?/),
  a('춤·노래', 'dance-train', '기차놀이 해', /기차놀이/),
  a('춤·노래', 'dance-circle', '둥글게 돌자', /(?:손잡고)?둥글게(?:둥글게)?(?:돌[아자])?/),
  a('춤·노래', 'music-on', '음악 틀어 줘', /(?:음악|노래)을?를?[틀켜]/),
  a('춤·노래', 'music-off', '음악 꺼', /(?:음악|노래)을?를?(?:꺼|끄|그만)/),
  a('춤·노래', 'faster', '더 신나게', /더?(?:신나게|빨리|빠르게)/),
  a('춤·노래', 'slower', '천천히', /더?(?:천천히|느리게)/),
  a('춤·노래', 'spin', '빙글빙글 돌아', /(?:빙글|뱅글|빙빙|뱅뱅)(?:빙글|뱅글)?(?:돌아|돌자)?|돌아(?![가와다])/),
  a('춤·노래', 'mimic', '따라 해', /따라[해하]|처럼해|흉내/),
  a('춤·노래', 'freeze', '얼음', /얼음|어름/),
  a('춤·노래', 'unfreeze', '땡', /땡/),
  a('춤·노래', 'sing', '노래해', /노래를?(?:해|하|불러|부르)/),

  a('재주', 'splits', '다리 찢어', /다리를?(?:쭉|쫙)?(?:찢|찌저|찌져|벌[려리])/),
  a('재주', 'one-leg', '한 발로 서', /한[발다]리?로?(?:서|들)/),
  a('재주', 'roll', '앞구르기 해', /앞?구르기|굴러/),
  a('재주', 'airplane', '비행기 해', /비행기/),
  a('재주', 'butterfly', '나비 자세 해', /나비(?:자세|처럼|해)/),
  a('재주', 'cat', '고양이 자세 해', /고양이(?:자세|처럼|해)/),
  a('재주', 'toes', '발끝 잡아', /발끝을?잡?/),
  a('재주', 'jump', '높이 뛰어', /높이뛰|점프/),
  a('재주', 'frog', '개구리 뛰기 해', /개구리(?:뛰|처럼|점프|해)/),
  a('재주', 'crab', '게걸음 해', /[게개]걸음/),
  a('재주', 'hoop', '훌라후프 해', /훌라[후우]프/),
  a('재주', 'kick', '태권도 발차기 해', /태권도(?:발차기)?|발차기/),

  a('꾸미기', 'change-clothes', '옷 갈아입어', /옷을?가라입|옷을?갈아입|갈아입/),
  a('꾸미기', 'costume', '공주 옷 입어', /(?:공주|왕자|드레스|동물|곰|소방관?|의사|요리사|우주인?|한복|원복|우비|비|겨울|잠|체육)(?:옷|복)?[을를으로]{0,2}(?:갈아)?입/),
  a('꾸미기', 'hat-on', '모자 써', /모자를?[써쓰]/),
  a('꾸미기', 'hat-off', '모자 벗어', /모자를?벗/),

  a('꾸미기', 'recolor', '모자 빨간색으로 바꿔', /(?:모자|옷|바지|치마|윗옷|신발|머리)?[을를]?[가-힣]{1,2}색(?!칠)(?:으로)?(?:바[꿔꾸])?|바[꿔꾸]/),
  a('꾸미기', 'glasses-on', '안경 써', /안경을?[써쓰]/),
  a('꾸미기', 'glasses-off', '안경 벗어', /안경을?벗/),
  a('꾸미기', 'wardrobe', '옷 입히기 하자', /옷(?:입히기|장)(?:하자|놀이)?/),

  a('생활', 'tidy', '정리해', /(?:블[록럭]|장난감|책상|책|교실)?[을를도]?(?:정리|치우|치워)/),
  a('생활', 'wash-hands', '손 씻어', /손을?(?:씻|씨서|닦)/),
  a('생활', 'snack', '간식 먹어', /(?:간식|밥|우유)[을를]?먹?|먹[어자으]/),
  a('생활', 'water', '물 마셔', /물을?(?:마[셔시]|먹)/),
  a('생활', 'teeth', '이 닦아', /이를?닦|양치|치카/),
  a('생활', 'toilet', '화장실 다녀와', /화장실에?(?:다녀와|갔다와|가)?/),
  a('생활', 'dress', '옷 입어', /옷을?입/),
  a('생활', 'shoes', '신발 신어', /신발을?신/),
  a('생활', 'go-home', '집에 가자', /집에(?:가|갈)|하원/),
  a('생활', 'greet', '안녕', /안녕(?:하세요)?/),
  a('생활', 'wipe', '닦자', /닦[자아]/),
  a('생활', 'tissue', '휴지 줘', /휴지/),
  a('생활', 'go-see', '보러 가자', /보러[가와]/),
  a('생활', 'nap', '낮잠 자', /낮잠을?자?|잠을?자|코자/),

  a('멈춤', 'stop', '그만', /그만(?:따라[해하])?|멈[춰추]|스톱/),
  a('멈춤', 'quiet', '조용히 해', /조용|쉿/),
  a('멈춤', 'walk', '뛰지 마', /(?:뛰|뛰어다니)지[마말]|걸어/),
  a('멈춤', 'no-fight', '싸우지 마', /(?:싸우|때리|밀)지[마말]/),

  a('관계', 'sorry', '사과해', /사과[해하]|미안하다고/),
  a('관계', 'hug', '안아 줘', /안아/),
  a('관계', 'hold-hands', '손 잡아', /손을?(?:잡|자바)/),
  a('관계', 'play-together', '같이 놀아', /(?:같이|가치|사이좋게)놀/),
  a('관계', 'yield', '양보해', /양보/),
  a('관계', 'share', '나눠 줘', /나[눠누]/),
  a('관계', 'help', '도와줘', /도와/),

  a('칭찬·위로', 'good', '잘했어', /잘[했하해]/),
  a('칭찬·위로', 'best', '최고야', /최고/),
  a('칭찬·위로', 'thanks', '고마워', /고[마맙]/),
  a('칭찬·위로', 'okay', '괜찮아', /괜찮|괜차나/),
  a('칭찬·위로', 'no-cry', '울지 마', /울지[마말]/),
  a('칭찬·위로', 'love', '사랑해', /사랑/),

  a('칭찬·위로', 'pretty', '예쁘다', /예[쁘뻐쁜]|이[쁘뻐쁜]|멋[지져있]/),
  a('칭찬·위로', 'congrats', '축하해', /축하/),
  a('칭찬·위로', 'yes', '그래', /그래(?![서도])|다녀와|갔다와|좋아/),

  a('수업', 'present', '발표해', /발표/),
  a('수업', 'answer', '대답해', /대답/),
  a('수업', 'clap', '박수 쳐', /박수|손뼉/),
  a('수업', 'count', '숫자 세어 봐', /숫자(?:를|좀)?(?:세[어자])?|세어/),

  { ...a('따르지 않는 말', 'refuse', '그러면 아파요', /때려|때리|밀어|꼬집|바보|멍청|못생/), refuse: true },
];

/** 몸짓과 자리만으로 끝나는 명령이 하는 일. 나머지는 perform.ts에 있다. */
export interface Plain { at?: SpotKind; anim: string; secs: number; face?: Face; say?: Line; run?: boolean; facing?: 'teacher' }
export const PLAIN: Record<string, Plain> = {
  'hand-down': { anim: 'handDown', secs: 6 },
  'hand-head': { anim: 'handHead', secs: 14, face: 'happy', facing: 'teacher' },
  lie: { anim: 'lie', secs: 20, face: 'happy' },
  'line-up': { at: 'line', anim: 'attention', secs: 30 },
  'come-front': { at: 'front', anim: 'stand', secs: 25, face: 'happy', facing: 'teacher' },
  'come-here': { at: 'front', anim: 'stand', secs: 25, face: 'happy', facing: 'teacher', run: true },
  'go-seat': { at: 'chair', anim: 'chair', secs: 45 },
  'gather-mat': { at: 'mat', anim: 'sit', secs: 50, face: 'happy' },
  blocks: { at: 'blocks', anim: 'build', secs: 28, face: 'happy' },
  house: { at: 'house', anim: 'cook', secs: 28, face: 'happy' },
  book: { at: 'book', anim: 'read', secs: 28 },
  draw: { at: 'art', anim: 'draw', secs: 28, face: 'happy' },
  water: { anim: 'drink', secs: 3.6, face: 'happy' },
  teeth: { at: 'sink', anim: 'brush', secs: 4.5, face: 'happy' },
  'wash-hands': { at: 'sink', anim: 'wash', secs: 3.8, face: 'happy' },
  dress: { anim: 'putOn', secs: 2.6 },
  shoes: { at: 'locker', anim: 'putOn', secs: 2.6 },
  quiet: { anim: 'shh', secs: 3 },
  present: { at: 'front', anim: 'talk', secs: 4, face: 'proud', facing: 'teacher', say: '우리 이름표 보세요' },
  answer: { anim: 'handUp', secs: 2.5, face: 'joy', facing: 'teacher', say: '네! 저요!' },
  clap: { anim: 'clap', secs: 5, face: 'joy' },
  count: { anim: 'count', secs: 4.5, face: 'happy', facing: 'teacher', say: '하나, 둘, 셋, 넷, 다섯!' },
  sing: { anim: 'sing', secs: 9, face: 'joy', facing: 'teacher' },
  greet: { anim: 'bow', secs: 1.9, face: 'joy', facing: 'teacher', say: '안녕하세요!' },
  'go-see': { at: 'window', anim: 'point', secs: 12, face: 'joy' },
  wipe: { anim: 'wipe', secs: 3.5 },
  tissue: { anim: 'give', secs: 2 },
};

export const EVERYONE = /[얘애예]들아|여러분|친구들|모두|다같이|다함께/;
