/* Occasion — 오늘(한국 시간)이 어떤 날인지: 시간대 + 명절·기념일 → 선생님 첫인사
   - 설날·추석은 음력이라 날짜 표를 둠 (앞뒤 하루 포함). 해가 바뀌면 표에 한 줄씩 더하면 됨 */
(function(){
"use strict";
const LUNAR = {
  seollal: ["2027-02-07", "2028-01-26", "2029-02-13", "2030-02-03", "2031-01-23"],
  chuseok: ["2026-09-25", "2027-09-15", "2028-10-03", "2029-09-22", "2030-09-12"]
};
const DAY = 864e5;
function kst(){ return new Date(Date.now() + 9 * 3600e3); }
const ymd = d => d.toISOString().slice(0, 10);
function now(){
  const d = kst(), md = ymd(d).slice(5), h = d.getUTCHours(), wd = d.getUTCDay();
  const near = list => list.some(x => Math.abs(new Date(x + "T00:00:00Z") - new Date(ymd(d) + "T00:00:00Z")) <= DAY);
  let k = "";
  if(near(LUNAR.seollal)) k = "seollal";
  else if(near(LUNAR.chuseok)) k = "chuseok";
  else if(md === "01-01" || md === "01-02") k = "newyear";
  else if(md === "02-14") k = "valentine";
  else if(md === "05-05") k = "children";
  else if(md === "05-08") k = "parents";
  else if(md === "10-31") k = "halloween";
  else if(md === "12-24" || md === "12-25") k = "christmas";
  else if(md === "12-31") k = "yearend";
  const tod = h < 5 ? "night" : h < 11 ? "morning" : h < 17 ? "afternoon" : h < 22 ? "evening" : "night";
  return {k, tod, wd, date: ymd(d), key: k || tod};
}
const EN = {seollal:"Lunar New Year (Seollal)", chuseok:"Chuseok, the Korean harvest festival", newyear:"New Year's Day", valentine:"Valentine's Day", children:"Children's Day in Korea", parents:"Parents' Day in Korea", halloween:"Halloween", christmas:"Christmas", yearend:"New Year's Eve"};
const WD = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

/* DRAM 수업 (한국어) 첫인사 — 선생님 이름 n */
function koTexts(name, n){
  const me = `${n}예요.`;
  return {
    seollal:   `${name}님, 새해 복 많이 받으세요! ${me} 설 연휴는 가족들과 따뜻하게 보내고 계세요? 떡국 드시고 한 살 더 똑똑해진 기념으로, 오늘은 가볍게 공부해 봐요.`,
    chuseok:   `${name}님, 즐거운 한가위 보내세요! ${me} 보름달처럼 넉넉한 추석 연휴 보내고 계세요? 송편 드시면서, 오늘은 편하게 들어 주세요.`,
    newyear:   `${name}님, 새해 복 많이 받으세요! ${me} 올해 세운 계획은 잘 시작하셨어요? 새해 첫 공부, 저랑 힘차게 시작해 봐요.`,
    valentine: `${name}님, 해피 발렌타인데이! ${me} 오늘 달콤한 하루 보내고 계세요? 저는 달콤한 DRAM 이야기를 준비했어요.`,
    children:  `${name}님, 오늘은 어린이날이에요! ${me} 가족들과 즐거운 하루 보내고 계세요? 오늘은 저도 신나게 설명해 드릴게요.`,
    parents:   `${name}님, 오늘은 어버이날이에요! ${me} 부모님께 안부 전화는 드리셨어요? 따뜻한 하루 보내시고, 우리는 짧고 굵게 공부해 봐요.`,
    halloween: `${name}님, 해피 할로윈! ${me} 오늘 재미있는 할로윈 보내고 계세요? 무서운 버그 대신, 재미있는 DRAM 이야기를 준비했어요.`,
    christmas: `${name}님, 메리 크리스마스! ${me} 가족들과 따뜻한 크리스마스 보내고 계세요? 오늘은 선물 같은 DRAM 이야기를 들려드릴게요.`,
    yearend:   `${name}님, 올 한 해 정말 수고 많으셨어요! ${me} 한 해 마무리는 잘하고 계세요? 올해의 마지막 공부, 저랑 함께해요.`,
    morning:   `${name}님, 좋은 아침이에요! ${me} 잘 주무셨어요? 요즘 회사 일은 어떠세요? 오늘 하루도 기분 좋게, 저랑 DRAM 공부로 가볍게 시작해 봐요.`,
    afternoon: `${name}님, 안녕하세요! ${me} 점심은 맛있게 드셨어요? 요즘 고객 메일이며 회의며 많이 바쁘시죠? 잠깐 숨 돌리면서 저랑 재미있게 공부해 봐요.`,
    evening:   `${name}님, 오늘 하루도 정말 수고 많으셨어요! ${me} 요즘 어떻게 지내세요? 피곤하실 텐데, 오늘은 편하게 들으시면서 같이 공부해 봐요.`,
    night:     `${name}님, 늦은 시간까지 공부하시네요! ${me} 요즘 많이 바쁘셨죠? 무리하지 마시고, 오늘은 핵심만 쏙쏙 짚어 드릴게요.`
  };
}
function koHello(name, n){ const o = now(); return {key: o.key, text: koTexts(name, n)[o.key]}; }
function koAll(name, n){ const H = koTexts(name, n); return Object.keys(H).map(key => ({key, text: H[key]})); }
/* 영어 코치 글자 대화 첫인사 */
function enHello(name, n){
  const o = now();
  const H = {
    seollal: `Happy Lunar New Year, ${name}! It's ${n}. Are you enjoying Seollal with your family?`,
    chuseok: `Happy Chuseok, ${name}! It's ${n}. Are you having a relaxing holiday with your family?`,
    newyear: `Happy New Year, ${name}! It's ${n}. How did you start the new year?`,
    valentine: `Happy Valentine's Day, ${name}! It's ${n}. Are you doing anything special today?`,
    children: `Happy Children's Day, ${name}! It's ${n}. Are you spending time with your family today?`,
    parents: `Happy Parents' Day, ${name}! It's ${n}. Did you get a chance to call your parents today?`,
    halloween: `Happy Halloween, ${name}! It's ${n}. Any spooky plans tonight?`,
    christmas: `Merry Christmas, ${name}! It's ${n}. Are you having a lovely Christmas with your family?`,
    yearend: `Hi ${name}, it's the last day of the year! It's ${n}. How was your year?`,
    morning: `Good morning, ${name}! It's ${n}. How have you been lately?`,
    afternoon: `Hi ${name}, good to see you! It's ${n}. How have you been lately?`,
    evening: `Good evening, ${name}! It's ${n}. How was your day today?`,
    night: `Hi ${name}, you're up late! It's ${n}. How have you been lately?`
  };
  return H[o.key];
}
/* 실시간 음성(Gemini Live) 첫마디 지시 */
function liveJoin(name){
  const o = now();
  return `(${name} just joined the voice call. Today is ${WD[o.wd]}, ${o.date}, ${o.tod} in Korea${o.k ? ", and it is " + EN[o.k] : ""}. ` +
    `Greet ${name} warmly by name${o.k ? " with a short, cheerful " + EN[o.k] + " greeting" : ""}, ask briefly how they have been recently (one short question), then ask your first question.)`;
}
window.Occasion = {now, koHello, koAll, enHello, liveJoin};
})();
