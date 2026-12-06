import {extraWords} from './extra-content.js';
import { courseTopics } from './course-content.js';

const foundations = [
  ['Опора: А и О / F и J','fj','а о аа оо ао оа','f j ff jj fj jf',[]],
  ['Средние пальцы','dk','ва ол ав ло вола','df jk fd kj dj fk',[]],
  ['Домашний ряд','sla;','фыва олдж фа вы до ложа','asdf jkl; sad dad ask all',['dad','sad','all','ask']],
  ['Верхний ряд: ближе к опоре','eiru','лук лак шлак душ','red read like ride',['read','red','like','ride']],
  ['Верхний ряд: расширяем зону','tyow','тут', 'water write tea work',['water','write','tea','work']],
  ['Верхний ряд целиком','ghqp','пора гора йод урок','hello good help play',['hello','good','help','play']],
  ['Нижний ряд: первые буквы','vmcn','мама сон море слон','home man milk can',['home','man','milk','can']],
  ['Нижний ряд целиком','bxz','мир зима книга язык','book box zoo baby',['book','box','zoo','baby']],
  ['Края клавиатуры',"[]',./`",'ёлка хлеб юла объём','rain sun tree leaf',['rain','sun','tree','leaf']],
  ['Заглавные и цифры','1234567890-=','Мама дома. 123 456 7890','Name Friend Please Thanks',['name','friend','please','thanks']]
];
// RU text in block five uses only positions already introduced.
foundations[4][2]='щука вода еда дело';

let unlocked=' ';
export const courseUnits = foundations.map((row,index)=>{
  const [title,keys,ru,en,words]=row;
  unlocked+=keys;
  return {id:'keys-'+index,title:String(title),level:0,newKeys:String(keys),keys:unlocked,
    ru:String(ru),en:String(en),words:/** @type {string[]} */(words),wordOnly:index<9,
    grammar:{title:index<2?'Сначала положение пальцев':'Слово и его смысл',explanation:index<2?'Найди выступы на А/О (F/J). Печатай медленно и возвращай палец домой.':'Сначала напечатай слово, затем вспомни его в короткой фразе. Полные фразы будем набирать после освоения букв.'}};
});
for(const topic of courseTopics) courseUnits.push({id:topic.id,title:topic.title,level:topic.level+1,newKeys:'',keys:unlocked,ru:'',en:'',words:topic.cards.map(c=>c.id),wordOnly:false,grammar:topic.grammar});

for(let i=0;i<extraWords.length;i+=5) {
  const cards=extraWords.slice(i,i+5);
  courseUnits.push({id:'extra-'+i/5,title:cards[0].topic+' · набор '+(i/5+1),level:5,newKeys:'',keys:unlocked,ru:'',en:'',words:cards.map(c=>c.id),wordOnly:false,grammar:{title:'Слово в короткой фразе',explanation:'Свяжи слово с предметом и смыслом всей фразы. Сначала набери образец, затем дополни пропуск и вспомни слово по-русски. Единственное и множественное число сохраняем как в примере.'}});
}

export function nextCourseIndex(completed) {
  const index=courseUnits.findIndex(u=>!completed.includes(u.id));
  return index<0?courseUnits.length-1:index;
}
