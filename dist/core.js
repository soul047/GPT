export const templates={
  plan:{name:'계획 세우기',summary:'목표를 작고 실행 가능한 단계로',placeholder:'예: 러시아 역사 퀴즈 만들기',xp:25},
  script:{name:'문의 대본',summary:'전화 전, 물어볼 말 준비하기',placeholder:'예: 과학관 주말 운영시간 문의',xp:20},
  todo:{name:'체크리스트',summary:'직접 체크할 할 일을 저장',placeholder:'예: 발표 자료, 연습, 파일 저장',xp:20}
};
export function draft(type,goal){
 const g=goal.trim(); if(!Object.hasOwn(templates,type)||!g) return [];
 if(type==='plan')return [g+'의 완료 기준 한 문장으로 정하기','먼저 필요한 자료 한 가지 골라 모으기','15분 동안 가장 작은 첫 단계 해보기','결과를 확인하고 다음에 할 일 하나 남기기'];
 if(type==='script')return [`안녕하세요. ‘${g}’에 대해 문의하려고 연락드렸어요.`,'가능한 시간, 비용, 준비물이 있는지 각각 알려주실 수 있을까요?','제가 이해한 내용이 맞는지 마지막으로 한 번 확인해도 될까요?'];
 const items=g.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean).slice(0,8);
 return items.length>1?items:[g+' 준비하기',g+' 진행하기',완료문구(g)];
}
function 완료문구(g){return g+' 결과 확인하기'}
export const quizzes=[
 {q:'태양계에서 가장 큰 행성은?',o:['토성','목성','해왕성'],a:1,why:'목성은 태양계에서 질량과 지름이 모두 가장 큰 행성이야.'},
 {q:'현재 러시아의 수도는?',o:['모스크바','상트페테르부르크','카잔'],a:0,why:'현재 러시아의 수도는 모스크바야.'},
 {q:'행성이 별을 도는 운동은?',o:['자전','일식','공전'],a:2,why:'자전은 자기 축을 도는 운동이고, 공전은 다른 천체 주위를 도는 운동이야.'}
];
export function reply(input){
 const s=input.trim();
 if(/테이아|달.{0,6}(만들|탄생|형성)|거대 충돌/.test(s)) return '거대 충돌 가설에서는 초기 지구와 테이아가 부딪힌 뒤, 궤도에 남은 물질로 달이 형성됐다고 봐. 계산마다 파편·원반·덩어리의 결과는 달라질 수 있어. 관측이 아니라 가설을 시뮬레이션과 비교하는 단계야.';
 if(/공전|자전/.test(s)) return '자전은 스스로 도는 운동, 공전은 다른 천체 주변을 도는 운동이야. 지구는 약 24시간마다 한 바퀴 자전하고, 약 1년에 태양을 한 바퀴 돌아.';
 if(/퀴즈|문제 내/.test(s)) return '퀴즈 미션에서 우주와 역사 문제에 도전해 봐. 기지의 ‘퀴즈 출격’을 누르면 바로 열려.';
 if(/체크리스트|계획|일정|문의|할 일/.test(s)) return '이건 미션으로 만들기 좋겠다. 미션 탭에서 계획·문의 대본·체크리스트 중 하나를 고르면 초안을 검토한 뒤 저장할 수 있어.';
 if(/안녕|하이/.test(s)) return '안녕, 탐험가! 오늘은 우주 질문 하나 던져 볼래, 아니면 첫 미션을 만들어 볼래?';
 return '기본 모드에서는 이 질문에 답할 수 없어. 위의 ‘모델 받기’로 기기 AI를 켜면 자유롭게 물어볼 수 있어.';
}
export function reward(data,amount){return {...data,xp:data.xp+amount}}
export function rank(xp){return {level:Math.floor(xp/100)+1,progress:xp%100}}
