import {extraWords,extraTexts} from './extra-content.js';
/** Original learning content. Tuple: English, Russian, example, example translation, topic. */
import {courseTopics,foundationCards} from './course-content.js';
const entries = [
  ['ask','спрашивать','Ask a question.','Задай вопрос.','Основы'],
  ['dad','папа','My dad is kind.','Мой папа добрый.','Основы'],
  ['all','все; всё','We all learn.','Мы все учимся.','Основы'],
  ['sad','грустный','Do not be sad.','Не грусти.','Основы'],
  ['fall','падать','Leaves fall in autumn.','Листья падают осенью.','Основы'],
  ['add','добавлять','Add some water.','Добавь немного воды.','Основы'],
  ['salad','салат','I like this salad.','Мне нравится этот салат.','Основы'],
  ['flask','фляга; колба','Fill the flask.','Наполни флягу.','Основы'],
  ['pet','домашний питомец','My pet is a cat.','Мой питомец — кот.','Основы'],
  ['red','красный','The apple is red.','Яблоко красное.','Основы'],
  ['tree','дерево','A bird is in the tree.','На дереве сидит птица.','Природа'],
  ['read','читать','I read every day.','Я читаю каждый день.','Учёба'],
  ['write','писать','Write a short note.','Напиши короткую записку.','Учёба'],
  ['road','дорога','This road is quiet.','Эта дорога тихая.','Путешествия'],
  ['water','вода','Drink some water.','Выпей немного воды.','Каждый день'],
  ['tea','чай','A cup of tea, please.','Чашку чая, пожалуйста.','Каждый день'],
  ['sun','солнце','The sun is warm.','Солнце тёплое.','Природа'],
  ['box','коробка','Open the box.','Открой коробку.','Каждый день'],
  ['mix','смешивать','Mix the milk and tea.','Смешай молоко и чай.','Каждый день'],
  ['zoo','зоопарк','We visit the zoo.','Мы посещаем зоопарк.','Путешествия'],
  ['can','мочь','You can do it.','Ты можешь это сделать.','Основы'],
  ['man','мужчина; человек','The man has a book.','У мужчины есть книга.','Основы'],
  ['calm','спокойный','Stay calm and try again.','Сохраняй спокойствие и попробуй снова.','Основы'],
  ['book','книга','This book is new.','Эта книга новая.','Учёба'],
  ['blue','синий','The sky is blue.','Небо синее.','Природа'],
  ['milk','молоко','I drink warm milk.','Я пью тёплое молоко.','Каждый день'],
  ['home','дом','I am at home.','Я дома.','Каждый день'],
  ['day','день','Have a good day.','Хорошего дня.','Каждый день'],
  ['time','время','Take your time.','Не торопись.','Каждый день'],
  ['food','еда','The food is fresh.','Еда свежая.','Каждый день'],
  ['work','работать; работа','I work from home.','Я работаю из дома.','Каждый день'],
  ['sleep','спать','I sleep well.','Я хорошо сплю.','Каждый день'],
  ['walk','гулять; ходить','Let us walk together.','Давай прогуляемся вместе.','Каждый день'],
  ['friend','друг','You are my friend.','Ты мой друг.','Каждый день'],
  ['learn','учиться','I learn something new.','Я узнаю что-то новое.','Учёба'],
  ['word','слово','Learn one word today.','Выучи сегодня одно слово.','Учёба'],
  ['think','думать','Think before you answer.','Подумай, прежде чем ответить.','Учёба'],
  ['speak','говорить','We speak English.','Мы говорим по-английски.','Учёба'],
  ['listen','слушать','Listen to the story.','Послушай историю.','Учёба'],
  ['practice','практиковаться','Practice a little each day.','Практикуйся понемногу каждый день.','Учёба'],
  ['grow','расти','Small plants grow slowly.','Маленькие растения растут медленно.','Природа'],
  ['leaf','лист растения','A green leaf falls.','Падает зелёный лист.','Природа'],
  ['rain','дождь','I like the sound of rain.','Мне нравится шум дождя.','Природа'],
  ['river','река','The river is wide.','Река широкая.','Природа'],
  ['green','зелёный','The grass is green.','Трава зелёная.','Природа'],
  ['sky','небо','Look at the sky.','Посмотри на небо.','Природа'],
  ['cloud','облако','A cloud covers the sun.','Облако закрывает солнце.','Природа'],
  ['bird','птица','A bird sings outside.','На улице поёт птица.','Природа'],
  ['city','город','This city is beautiful.','Этот город красивый.','Путешествия'],
  ['train','поезд','The train is on time.','Поезд идёт вовремя.','Путешествия'],
  ['map','карта','Look at the map.','Посмотри на карту.','Путешествия'],
  ['travel','путешествовать','I like to travel.','Я люблю путешествовать.','Путешествия'],
  ['place','место','This is a quiet place.','Это тихое место.','Путешествия'],
  ['ticket','билет','I need a train ticket.','Мне нужен билет на поезд.','Путешествия'],
  ['hello','привет','Hello, my friend!','Привет, мой друг!','Общение'],
  ['please','пожалуйста','Help me, please.','Помоги мне, пожалуйста.','Общение'],
  ['thanks','спасибо','Thanks for your help.','Спасибо за твою помощь.','Общение'],
  ['good','хороший','That is a good idea.','Это хорошая идея.','Общение'],
  ['happy','счастливый','I am happy to see you.','Я рад тебя видеть.','Общение'],
  ['smile','улыбка; улыбаться','Your smile is lovely.','У тебя прекрасная улыбка.','Общение'],
  ['help','помогать','Can you help me?','Ты можешь мне помочь?','Общение'],
  ['together','вместе','We learn together.','Мы учимся вместе.','Общение'],
  ['small','маленький','Start with a small step.','Начни с маленького шага.','Учёба'],
  ['step','шаг','Take one more step.','Сделай ещё один шаг.','Учёба'],
  ['flow','поток','Find your own flow.','Найди свой ритм.','Учёба'],
  ['light','свет; лёгкий','Let in some light.','Впусти немного света.','Природа'],
  ['slow','медленный','A slow start is fine.','Неспешное начало — это нормально.','Учёба'],
  ['new','новый','Today is a new day.','Сегодня новый день.','Основы'],
  ['coffee','кофе','I make coffee at home.','Я готовлю кофе дома.','Каждый день'],
  ['morning','утро','It is a quiet morning.','Сейчас тихое утро.','Каждый день'],
  ['music','музыка','Music helps me relax.','Музыка помогает мне расслабиться.','Каждый день'],
  ['beautiful','красивый','What a beautiful day!','Какой прекрасный день!','Общение']
];

const authored=[...foundationCards.map(c=>({...c,topic:'Первые слова'})),...courseTopics.flatMap(t=>t.cards.map(c=>({...c,topic:t.title})))];
export const vocabulary = [...new Map([...extraWords,...entries.map(([en,ru,example,translation,topic])=>({id:en,en,ru,example,translation,topic})),...authored.map(c=>({id:c.id,en:c.en,ru:c.ru,example:c.phrase,translation:c.translation,topic:c.topic}))].map(w=>[w.id,w])).values()];
export const wordMap = new Map(vocabulary.map(w => [w.id, w]));
export const topics = [...new Set(vocabulary.map(w => w.topic))];
export const lessons = [
  { id: 'anchors', name: 'Точки опоры', keys: 'F J', description: 'Указательные пальцы на F и J. Почувствуй выступы на клавишах.', text: 'f j f j ff jj fj jf f j ff jj', words: [], icon: 'keyboard' },
  { id: 'home', name: 'Домашний ряд', keys: 'A S D F J K L', description: 'Верни пальцы на домашний ряд после каждого нажатия.', text: 'ask dad all sad fall add salad flask ask fall', words: ['ask','dad','all','sad','fall','add','salad','flask'], icon: 'home' },
  { id: 'top', name: 'Тянемся выше', keys: 'Q W E R T Y U I O P', description: 'Добавим верхний ряд. Двигай пальцами, а не всей кистью.', text: 'pet red tree read write road water tea read tree', words: ['pet','red','tree','read','write','road','water','tea'], icon: 'sun' },
  { id: 'bottom', name: 'Ещё один ряд', keys: 'Z X C V B N M', description: 'Освой нижний ряд. Держи запястья свободно.', text: 'sun box mix zoo can man calm book blue milk', words: ['sun','box','mix','zoo','can','man','calm','book','blue','milk'], icon: 'layers' },
  { id: 'daily', name: 'Каждый день', keys: 'QWERTY', description: 'Знакомые действия и вещи. Печатай и запоминай перевод.', text: 'home day time food work sleep walk friend coffee morning music', words: ['home','day','time','food','work','sleep','walk','friend','coffee','morning','music'], icon: 'coffee' },
  { id: 'learn', name: 'Учимся учиться', keys: 'QWERTY', description: 'Слова, которые пригодятся в изучении английского.', text: 'learn word read write think speak listen practice small step', words: ['learn','word','read','write','think','speak','listen','practice','small','step'], icon: 'book' },
  { id: 'nature', name: 'Мир вокруг', keys: 'QWERTY', description: 'Небольшая прогулка по английской лексике.', text: 'grow leaf rain river green sky cloud bird sun light', words: ['grow','leaf','rain','river','green','sky','cloud','bird','sun','light'], icon: 'leaf' },
  { id: 'talk', name: 'Давай поговорим', keys: 'QWERTY', description: 'Простые слова для доброго разговора.', text: 'hello please thanks good happy smile help together beautiful', words: ['hello','please','thanks','good','happy','smile','help','together','beautiful'], icon: 'chat' }
];
export const texts = [...extraTexts,
  { title: 'Маленькие шаги', level: 'A1', text: 'I learn a new word every day. I read a book and write a short note. Small steps help me grow.', translation: 'Я учу новое слово каждый день. Я читаю книгу и пишу короткую записку. Маленькие шаги помогают мне расти.' },
  { title: 'Тихое утро', level: 'A1', text: 'It is a quiet morning. I am at home with a cup of tea. The sun is warm and the sky is blue. Today is a good day to learn.', translation: 'Сейчас тихое утро. Я дома с чашкой чая. Солнце тёплое, а небо синее. Сегодня хороший день для учёбы.' },
  { title: 'Найди свой ритм', level: 'A2', text: 'Learning a language takes time. You do not need to be perfect. Read a little, listen to a story, and speak with a friend. Every small step helps you feel more confident. Take your time and enjoy the flow.', translation: 'Изучение языка требует времени. Тебе не нужно быть идеальным. Немного почитай, послушай историю и поговори с другом. Каждый маленький шаг помогает чувствовать себя увереннее. Не торопись и наслаждайся процессом.' },
  { title: 'Небольшое путешествие', level: 'A2', text: 'My friend and I travel to a new city by train. We have a map and a plan for the day. First, we walk along the river. Then we find a quiet place to drink coffee. The city is beautiful, and we are happy to be here together.', translation: 'Мы с другом едем в новый город на поезде. У нас есть карта и план на день. Сначала мы гуляем вдоль реки. Затем находим тихое место, чтобы выпить кофе. Город красивый, и мы рады быть здесь вместе.' }
];

export const fingerGroups = [
  { id: 'left-pinky', keys: '`1qaz', home: 'A', name: 'Левый мизинец', color: 'pink' },
  { id: 'left-ring', keys: '2wsx', home: 'S', name: 'Левый безымянный', color: 'orange' },
  { id: 'left-middle', keys: '3edc', home: 'D', name: 'Левый средний', color: 'yellow' },
  { id: 'left-index', keys: '45rtfgvb', home: 'F', name: 'Левый указательный', color: 'mint' },
  { id: 'right-index', keys: '67yuhjnm', home: 'J', name: 'Правый указательный', color: 'mint' },
  { id: 'right-middle', keys: '8ik,', home: 'K', name: 'Правый средний', color: 'yellow' },
  { id: 'right-ring', keys: '9ol.', home: 'L', name: 'Правый безымянный', color: 'orange' },
  { id: 'right-pinky', keys: "0-=p;/'[]\\", home: ';', name: 'Правый мизинец', color: 'pink' }
];
const shiftedKeys = { '!':'1','@':'2','#':'3','$':'4','%':'5','^':'6','&':'7','*':'8','(':'9',')':'0','_':'-','+':'=',':':';','"':"'",'<':',','>':'.','?':'/','{':'[','}':']','|':'\\' };
const enPhysical="`qwertyuiop[]asdfghjkl;'zxcvbnm,./";
const ruPhysical='ёйцукенгшщзхъфывапролджэячсмитьбю.';
const ruShift={'!':'1','"':'2','№':'3',';':'4','%':'5',':':'6','?':'7','*':'8','(':'9',')':'0','_':'-','+':'=',',':'/'};
export function keyLabel(key,layout='en') {
  if(!key)return '';
  const i=enPhysical.indexOf(key.toLowerCase());
  return layout==='ru'&&i>=0?ruPhysical[i]:key;
}
export function physicalKeyFor(key,layout='en') {
  if(!key)return '';
  if(layout!=='ru')return shiftedKeys[key]||key.toLowerCase();
  if(ruShift[key])return ruShift[key];
  const i=ruPhysical.indexOf(key.toLowerCase());
  return i>=0?enPhysical[i]:/^[0-9 =\-]$/.test(key)?key:'';
}
export function guidanceFor(key,layout='en') {
  if (key === ' ') return { fingers: ['left-thumb','right-thumb'], key: ' ', home: 'пробел', label: 'Большой палец любой руки', shiftKey: '' };
  const base = physicalKeyFor(key||'',layout);
  const group = fingerGroups.find(g => base && g.keys.includes(base));
  const shift = layout==='ru' ? !!ruShift[key] || /[А-ЯЁ]/.test(key) : !!shiftedKeys[key] || !!key && /[A-Z]/.test(key);
  const shiftKey = shift && group ? (group.id.startsWith('left') ? 'right-pinky' : 'left-pinky') : '';
  return { fingers: group ? [group.id,...(shiftKey ? [shiftKey] : [])] : [], key: base || '', home: group?keyLabel(group.home,layout).toUpperCase():'', label: group?.name || 'Выбери клавишу', shiftKey };
}
export function fingerFor(key) {
  const guide = guidanceFor(key);
  return { name: guide.label, color: fingerGroups.find(g => g.id === guide.fingers[0])?.color || 'mint' };
}
