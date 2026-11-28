/* AI 음성 코치 · 관심사와 주제 목록
   - INTERESTS: 일반 회화용 관심사 (아이디마다 여러 개 고름) → AI 선생님이 그중에서 주제를 골라 질문
   - OPIC: OPIc 시험 준비용 (Background Survey 주제 + 돌발 + 롤플레이), 주제마다 3문항 콤보
     (묘사 → 루틴·비교 → 과거 경험) 실제 시험 흐름과 같은 순서 */
window.COACH_INTERESTS = [
 {k:"work", ko:"반도체·기술 업무", en:"Chips & tech work", q:[
  "What part of your job do you enjoy the most, and why?",
  "Explain one product you work on to someone outside the industry.",
  "What was the most difficult customer request you handled recently?",
  "How do you think AI will change your work in the next five years?"]},
 {k:"biz", ko:"비즈니스 미팅·이메일", en:"Business meetings & email", q:[
  "How do you usually start a meeting with a new customer?",
  "Tell me about a meeting that didn't go as planned. What happened?",
  "How do you politely say no to a customer in English?",
  "What makes a business email clear and effective, in your opinion?"]},
 {k:"travel", ko:"여행", en:"Travel", q:[
  "Where is the best place you have ever travelled to? What made it special?",
  "Do you prefer planning every detail or travelling spontaneously? Why?",
  "Tell me about a problem you had on a trip and how you solved it.",
  "If you could go anywhere next month, where would you go and what would you do?"]},
 {k:"movies", ko:"영화·드라마", en:"Movies & dramas", q:[
  "What is a movie or drama you watched recently? Tell me the story briefly.",
  "Who is your favourite actor, and what do you like about them?",
  "Do you prefer watching movies at home or in a theatre? Why?",
  "Tell me about a movie that changed the way you think."]},
 {k:"music", ko:"음악", en:"Music", q:[
  "What kind of music do you listen to, and when do you usually listen to it?",
  "Tell me about a song that brings back a special memory.",
  "Have you ever been to a concert? Describe the experience.",
  "How has your taste in music changed since you were young?"]},
 {k:"sports", ko:"운동·자전거·걷기", en:"Exercise, cycling & walking", q:[
  "What do you do to stay healthy? Describe your routine.",
  "Where do you like to ride a bike or go for a walk? Describe the place.",
  "Tell me about a time you pushed yourself physically.",
  "What sport would you like to try, and why?"]},
 {k:"food", ko:"요리·맛집·카페", en:"Food, restaurants & cafés", q:[
  "What is your favourite restaurant or café? Describe it.",
  "Tell me about a dish you can cook well. How do you make it?",
  "What Korean food would you recommend to a foreign visitor, and why?",
  "Tell me about a memorable meal you had."]},
 {k:"money", ko:"투자·경제", en:"Investing & economy", q:[
  "How do you usually make decisions about saving or investing?",
  "What economic news caught your attention recently? Why?",
  "What advice would you give a young person about money?",
  "Tell me about a financial decision you are glad you made."]},
 {k:"home", ko:"집·부동산·동네", en:"Home, housing & neighbourhood", q:[
  "Describe your neighbourhood. What do you like about it?",
  "What would your ideal home look like?",
  "How have housing prices changed where you live, and how do people feel about it?",
  "Tell me about a home you lived in when you were a child."]},
 {k:"family", ko:"가족·육아·교육", en:"Family, parenting & education", q:[
  "Tell me about your family. What do you usually do together on weekends?",
  "What is the most challenging part of raising children today?",
  "How is school life different now compared with when you were a student?",
  "Tell me about a family tradition you enjoy."]},
 {k:"books", ko:"책·자기계발", en:"Books & self-growth", q:[
  "What book are you reading now, or what was the last book you read?",
  "Tell me about a habit you built that really helped you.",
  "What new skill would you like to learn this year, and why?",
  "Who has influenced you the most, and how?"]},
 {k:"ai", ko:"IT·AI·스마트폰", en:"IT, AI & smartphones", q:[
  "Which apps or AI tools do you use every day? How do they help you?",
  "Do you think people spend too much time on their phones? Why or why not?",
  "Tell me about a time technology made your life much easier, or harder.",
  "What worries you, or excites you, about AI?"]},
 {k:"culture", ko:"문화·역사·공연", en:"Culture, history & shows", q:[
  "Tell me about a museum, palace or historic place you visited.",
  "What Korean tradition would you like foreigners to know about?",
  "Describe a performance or exhibition you went to.",
  "If you could live in any period of history, which would you choose?"]},
 {k:"health", ko:"건강·생활습관", en:"Health & daily habits", q:[
  "What does a healthy day look like for you?",
  "How do you deal with stress?",
  "Tell me about a change you made for your health.",
  "How has your sleep or diet changed over the years?"]}
];

window.COACH_OPIC = {
 levels:["IM1","IM2","IM3","IH","AL"],
 /* 설문(Background Survey)에서 고르는 주제 */
 survey:[
  {k:"home", ko:"사는 곳·집", en:"Your home", q:[
   "Tell me about the place where you live. What does it look like? Describe it in as much detail as possible.",
   "What do you usually do at home on weekdays and on weekends? Tell me about your routine.",
   "Have there been any changes to your home since you moved in? Tell me what changed and why."]},
  {k:"neigh", ko:"동네·이웃", en:"Your neighbourhood", q:[
   "Describe your neighbourhood. What can you see when you walk around?",
   "How is your neighbourhood different now from when you first moved there?",
   "Tell me about a memorable thing that happened in your neighbourhood."]},
  {k:"movies", ko:"영화 보기", en:"Watching movies", q:[
   "You indicated that you like watching movies. What kinds of movies do you like, and why?",
   "Tell me what you usually do before and after going to the movies.",
   "Tell me about the most memorable movie you have seen. What happened, and why was it memorable?"]},
  {k:"show", ko:"공연·콘서트 보기", en:"Shows & concerts", q:[
   "What kinds of performances or concerts do you like to go to?",
   "Describe the last concert or show you went to, from beginning to end.",
   "Tell me about a special experience you had at a concert or performance."]},
  {k:"park", ko:"공원 가기", en:"Going to the park", q:[
   "You said you like going to parks. Describe a park you often go to.",
   "What do you usually do when you go to the park? Who do you go with?",
   "Tell me about a memorable experience you had at a park."]},
  {k:"cafe", ko:"카페 가기", en:"Going to cafés", q:[
   "Describe your favourite café. What does it look like, and why do you like it?",
   "How often do you go to cafés, and what do you usually do there?",
   "Tell me about a memorable experience you had at a café."]},
  {k:"music", ko:"음악 감상", en:"Listening to music", q:[
   "What kind of music do you like? Who are your favourite musicians?",
   "When and where do you usually listen to music? How do you listen to it?",
   "How has your taste in music changed over time? Tell me about it."]},
  {k:"cook", ko:"요리하기", en:"Cooking", q:[
   "What dishes do you like to cook? Describe one of them.",
   "Tell me step by step how you prepare a meal you often make.",
   "Tell me about a time when something went wrong while you were cooking."]},
  {k:"walk", ko:"걷기·조깅", en:"Walking & jogging", q:[
   "Where do you usually go walking or jogging? Describe the place.",
   "Tell me about your walking or jogging routine. When, how long, and with whom?",
   "Tell me about a memorable experience you had while walking or jogging."]},
  {k:"bike", ko:"자전거 타기", en:"Riding a bike", q:[
   "Where do you usually ride your bike? Describe the route.",
   "What do you need to prepare before riding? Tell me your routine.",
   "Tell me about a special or unexpected experience you had while riding a bike."]},
  {k:"gym", ko:"헬스·요가·수영", en:"Gym, yoga & swimming", q:[
   "Describe the gym, pool or studio you go to.",
   "What do you usually do when you work out? Tell me about your routine.",
   "When did you first start exercising, and how has it changed you?"]},
  {k:"trip_kr", ko:"국내 여행", en:"Domestic travel", q:[
   "Where do you like to travel in Korea? Describe one of those places.",
   "What do you usually do to prepare for a trip?",
   "Tell me about a memorable domestic trip. What happened from beginning to end?"]},
  {k:"trip_abroad", ko:"해외 여행", en:"Travelling abroad", q:[
   "Tell me about a country you have visited. What was it like?",
   "What do you usually do when you arrive in a new country?",
   "Tell me about an unexpected problem you had while travelling abroad and how you handled it."]},
  {k:"staycation", ko:"집에서 보내는 휴가", en:"Vacation at home", q:[
   "What do you usually do when you spend your vacation at home?",
   "Who do you like to spend your vacation at home with, and what do you do together?",
   "Tell me about a vacation at home that you really enjoyed."]}
 ],
 /* 돌발 주제 (설문과 상관없이 나옴) */
 random:[
  {k:"weather", ko:"날씨·계절", en:"Weather & seasons", q:[
   "Describe the weather in your country. How is it different in each season?",
   "What do people in your country usually do in summer and in winter?",
   "Tell me about a memorable experience you had because of the weather."]},
  {k:"recycle", ko:"재활용", en:"Recycling", q:[
   "Tell me about recycling in your country. How do people recycle?",
   "Describe what you do to recycle at home.",
   "Tell me about a problem related to recycling you experienced or heard about."]},
  {k:"phone", ko:"휴대폰·기술", en:"Phones & technology", q:[
   "What kind of phone do you have, and what do you mostly use it for?",
   "How have phones changed compared with the past?",
   "Tell me about a time you had a problem with your phone."]},
  {k:"transport", ko:"교통", en:"Transportation", q:[
   "Describe public transportation in your city.",
   "How do you usually get to work or school? Tell me your routine.",
   "Tell me about a memorable experience you had on public transportation."]},
  {k:"holiday", ko:"명절·휴일", en:"Holidays", q:[
   "Tell me about an important holiday in your country.",
   "What do you usually do during that holiday? Who do you spend it with?",
   "Tell me about a memorable holiday from your childhood."]},
  {k:"bank", ko:"은행", en:"Banks", q:[
   "Describe a bank you usually go to.",
   "What do you usually do at a bank, and how has banking changed?",
   "Tell me about a problem you had at a bank."]},
  {k:"hotel", ko:"호텔", en:"Hotels", q:[
   "Describe a hotel you stayed in. What was it like?",
   "What do you usually do when you check in to a hotel?",
   "Tell me about a memorable experience you had at a hotel."]}
 ],
 /* 롤플레이 (11~13번 문항: 질문하기 → 문제 해결 → 관련 경험) */
 roleplay:[
  {k:"rp_rest", ko:"롤플레이 · 식당 예약", en:"Role-play · restaurant booking", q:[
   "I'd like to give you a situation and ask you to act it out. You want to book a table at a restaurant for a family dinner. Call the restaurant and ask three or four questions.",
   "There is a problem. When you arrive, the restaurant has no record of your booking. Explain the situation and suggest two or three alternatives.",
   "That's the end of the situation. Have you ever had a problem with a reservation? Tell me what happened and how it was solved."]},
  {k:"rp_shop", ko:"롤플레이 · 물건 사기·교환", en:"Role-play · buying & exchanging", q:[
   "I'd like you to act out a situation. You want to buy a new phone. Go to the store and ask the clerk three or four questions.",
   "You bought the phone, but it doesn't work properly. Call the store, explain the problem and suggest two or three ways to solve it.",
   "That's the end of the situation. Tell me about a time you had to return or exchange something."]},
  {k:"rp_trip", ko:"롤플레이 · 여행 계획", en:"Role-play · travel plans", q:[
   "You are planning a trip with a friend. Call your friend and ask three or four questions about the plan.",
   "Unfortunately, you can't go on the date you planned. Call your friend, explain the situation and offer two or three alternatives.",
   "That's the end of the situation. Tell me about a time your plans changed suddenly."]}
 ]
};
