self.OBLACHKO_BUILD='fixed75';   /* версия сборки: показывается на экране профиля — по ней видно, какая версия реально загружена */
/* fixed51: ПОДДЕРЖКА СТАРЫХ БРАУЗЕРОВ. Библиотека Telegram при входе по ключу вызывает новые функции JavaScript (bytes.toReversed и др.), которых нет в старых
   браузерах/WebView (до Chrome 110, Safari 16) — вход падал с «Не вышло: bytes.toReversed is not a function». Этот блок выполняется ПЕРВЫМ (до всех модулей и библиотеки)
   и добавляет недостающее, только если его нет: массивы и типизированные массивы (toReversed, toSorted, toSpliced, with, at, findLast, findLastIndex),
   Object.hasOwn, Object.groupBy / Map.groupBy, Promise.withResolvers, String.prototype.at / replaceAll. Откат: удалить блок. */
(function(){try{
  const def=(o,n,f)=>{if(o&&typeof o[n]!=='function')Object.defineProperty(o,n,{value:f,writable:true,configurable:true})};
  const TA=['Int8Array','Uint8Array','Uint8ClampedArray','Int16Array','Uint16Array','Int32Array','Uint32Array','Float32Array','Float64Array','BigInt64Array','BigUint64Array'].map(n=>self[n]).filter(Boolean).map(c=>c.prototype);
  const clone=o=>Array.isArray(o)?Array.prototype.slice.call(o):new o.constructor(o);
  const rel=(i,n)=>{i=Math.trunc(+i)||0;return i<0?n+i:i};
  for(const P of [Array.prototype,...TA]){
    def(P,'toReversed',function(){return clone(this).reverse()});
    def(P,'toSorted',function(c){if(c!==undefined&&typeof c!=='function')throw new TypeError('comparator must be a function');return clone(this).sort(c)});
    def(P,'with',function(i,v){const n=this.length,k=rel(i,n);if(k<0||k>=n)throw new RangeError('Invalid index : '+i);const c=clone(this);c[k]=v;return c});
    def(P,'at',function(i){const k=rel(i,this.length);return k<0||k>=this.length?undefined:this[k]});
    def(P,'findLast',function(f,t){for(let i=this.length-1;i>=0;i--)if(f.call(t,this[i],i,this))return this[i]});
    def(P,'findLastIndex',function(f,t){for(let i=this.length-1;i>=0;i--)if(f.call(t,this[i],i,this))return i;return -1});
  }
  def(Array.prototype,'toSpliced',function(...a){const c=Array.prototype.slice.call(this);c.splice(...a);return c});
  def(Object,'hasOwn',(o,k)=>Object.prototype.hasOwnProperty.call(Object(o),k));
  def(Object,'groupBy',(it,f)=>{const r=Object.create(null);let i=0;for(const v of it){const k=f(v,i++);(r[k]||(r[k]=[])).push(v)}return r});
  if(typeof Map!=='undefined')def(Map,'groupBy',(it,f)=>{const r=new Map();let i=0;for(const v of it){const k=f(v,i++);if(!r.has(k))r.set(k,[]);r.get(k).push(v)}return r});
  def(Promise,'withResolvers',function(){let resolve,reject;const promise=new this((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}});
  def(String.prototype,'at',function(i){const k=rel(i,this.length);return k<0||k>=this.length?undefined:this.charAt(k)});
  def(String.prototype,'replaceAll',function(a,b){if(a instanceof RegExp){if(!a.global)throw new TypeError('replaceAll must be called with a global RegExp');return this.replace(a,b)}return this.split(String(a)).join(typeof b==='function'?b(String(a)):b)});
}catch(e){}})();
/* СПИСОК МОДУЛЕЙ ПРИЛОЖЕНИЯ — единственное место, где перечислены файлы кода.
   Порядок важен: файлы выполняются сверху вниз, как один большой скрипт.
   Читают этот файл и страница (index.html), и сервис-воркер (sw.js — для работы без интернета).
   Новый модуль: создайте файл расширение-имя.js (расширение) или функция-имя.js (функция) прямо в корне проекта (без папок) и добавьте его имя строкой ПЕРЕД 'ядро-99-запуск.js'.
   Подробно: ДОКУМЕНТАЦИЯ_Облачко.txt, раздел 17. */
self.OBLACHKO_MODULES=[
  'vendor/liquid-glass-js/html2canvas.min.js',
  'vendor/liquid-glass-js/container.js',
  'vendor/liquid-glass-js/button.js',
  'liquid-glass.min.js',
  'ядро-01-основа.js',
  'ядро-02-загрузка-состояние-ЗАЩИЩЕНО.js',
  'ядро-03-состояние-доступ.js',
  'ядро-04-консоль.js',
  'ядро-05-музыка-ЗАЩИЩЕНО.js',
  'функция-статистика.js',
  'ядро-06-выбор-папки-ЗАЩИЩЕНО.js',
  'ядро-07-расширения.js',
  'расширение-темы.js',
  'расширение-твоя-волна.js',
  'расширение-музыка-из-чата.js',
  'расширение-дерево-репозиториев.js',
  'ядро-08-параметры-расширения.js',
  'расширение-быстрого-доступа.js',
  'функция-установка-приложения.js',
  'расширение-стего-утилита.js',
  'расширение-журнал-тренировок.js',
  'расширение-журнал-тренировок-приложение.js',
  'расширение-финансы-приложение.js',
  'расширение-финансы.js',
  'расширение-заметки.js',
  'расширение-заметки-вложения.js',
  'расширение-задачи-на-шторке.js',
  'функция-кнопки-у-замка.js',
  'функция-профиль-шторки.js',
  'ядро-09-управление-расширениями.js',
  'ядро-10-параметры-папки.js',
  'функция-объявления.js',
  'функция-журнал-работы.js',
  'ядро-11-пользователи.js',
  'ядро-12-подключение.js',
  'ядро-13-чтение-архива.js',
  'ядро-14-кэш.js',
  'ядро-15-скачивание.js',
  'ядро-16-обложки.js',
  'ядро-17-показ-списка.js',
  'ядро-18-плеер.js',
  'ядро-19-загрузка-ЗАЩИЩЕНО.js',
  'ядро-20-выбор-перенос.js',
  'расширение-предпросмотр-поток.js',
  'ядро-21-просмотр.js',
  'ядро-22-вход.js',
  'расширение-пакетная-загрузка.js',
  'расширение-временные-ссылки.js',
  'расширение-галерея.js',
  'расширение-обмена-рядом.js',
  'ядро-23-выход-назад.js',
  'функция-режим-администратора.js',
  /* ↓↓↓ сюда добавлять новые модули (расширение-..., функция-...) ↓↓↓ */
  'ядро-99-запуск.js',
];
