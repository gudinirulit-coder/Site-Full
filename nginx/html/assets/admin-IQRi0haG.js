import"./modulepreload-polyfill-B5Qt9EMX.js";const B="autello_admin_token";function O(){return localStorage.getItem(B)}function L(t){t?localStorage.setItem(B,t):localStorage.removeItem(B)}function F(){const t=O();return t?{Authorization:`Bearer ${t}`}:{}}const N="/api";async function f(t,e={},a=!0){const n={"Content-Type":"application/json",...e.headers};a&&Object.assign(n,F());const s=await fetch(`${N}${t}`,{...e,headers:n});if(s.status===401&&a)throw L(null),window.location.reload(),new Error("Сессия истекла");if(!s.ok){const i=await s.json().catch(()=>({})),r=typeof i.detail=="string"?i.detail:Array.isArray(i.detail)?i.detail.map(o=>o.msg).join(", "):s.statusText;throw new Error(r||"Ошибка запроса")}if(s.status!==204)return s.json()}async function R(){return(await f("/auth/registration-available",{},!1)).registration_available}async function z(t,e){const a=await f("/auth/login",{method:"POST",body:JSON.stringify({login:t,password:e})},!1);return L(a.access_token),a.access_token}async function J(t,e){const a=await f("/auth/register",{method:"POST",body:JSON.stringify({login:t,password:e})},!1);return L(a.access_token),a.access_token}async function G(){if(!O())return null;try{return await f("/auth/me")}catch{return L(null),null}}async function K(){return f("/admin?active_only=false")}async function U(t){return f("/admin",{method:"POST",body:JSON.stringify(t)})}async function W(t,e){return f(`/admin/${t}`,{method:"PATCH",body:JSON.stringify(e)})}async function Y(t){await f(`/admin/${t}`,{method:"DELETE"})}async function Q(){return f("/applications/dashboard?limit=200")}async function V(t=500,e=0){return f(`/behavior-metrics?limit=${t}&offset=${e}`)}async function X(){let e=0;const a=[];for(;;){const n=await V(500,e);if(a.push(...n),n.length<500||(e+=500,e>2e4))break}return a}function Z(){L(null)}function u(t){const e=document.createElement("div");return e.textContent=t,e.innerHTML}function tt(t){return`lead-tier lead-tier--${t}`}function m(t,e){return e?`<div class="lead-detail__row"><dt>${u(t)}</dt><dd>${u(e)}</dd></div>`:""}function et(t){var i;const e=t.analysis,a=((i=t.selected_services)==null?void 0:i.length)>0?t.selected_services.map(r=>u(r.title)).join(" · "):"—",n=t.phone.replace(/\s/g,""),s=e.reasons.map(r=>`<li>${u(r)}</li>`).join("");return`
    <article
      class="lead-card ${tt(e.ice_tier)}"
      data-lead-id="${t.id}"
      data-ice-tier="${e.ice_tier}"
      data-worth-time="${e.worth_time}"
      data-need-manager="${e.personal_manager}"
    >
      <header class="lead-card__head">
        <div class="lead-card__main">
          <span class="lead-card__tier">${u(e.ice_tier_label)}</span>
          <span class="lead-card__score">${e.ice_score}/100</span>
          <h3 class="lead-card__name">${u(t.name)}</h3>
          <p class="lead-card__meta">${u(e.urgency_label)} · ${u(e.department)}</p>
        </div>
        <div class="lead-card__actions">
          <a class="admin-btn admin-btn--primary admin-btn--sm" href="tel:${u(n)}">Позвонить</a>
          <a class="admin-btn admin-btn--ghost admin-btn--sm" href="mailto:${u(t.email)}">Email</a>
          <button type="button" class="admin-btn admin-btn--ghost admin-btn--sm" data-toggle-lead="${t.id}">
            Подробнее
          </button>
        </div>
      </header>
      <div class="lead-card__badges">
        <span class="lead-badge">${u(e.worth_time_label)}</span>
        <span class="lead-badge">${u(e.personal_manager_label)}</span>
        <span class="lead-badge">Бюджет: ${u(t.budget)}</span>
      </div>
      <div class="lead-card__detail" id="lead-detail-${t.id}" hidden>
        <dl class="lead-detail">
          ${m("Телефон",t.phone)}
          ${m("Email",t.email)}
          ${m("Связь",t.preferred_contact_method)}
          ${m("Ниша",t.business_niche)}
          ${m("Компания",t.company_size)}
          ${m("Объём",t.task_volume)}
          ${m("Роль",t.contact_role)}
          ${m("Срок",t.deadline)}
          ${m("Услуги",a)}
          ${m("Комментарий",t.comments)}
          ${m("Дата",new Date(t.created_at).toLocaleString("ru-RU"))}
        </dl>
        <div class="lead-reasons">
          <h4>Почему такая оценка</h4>
          <ul>${s||"<li>Недостаточно сигналов</li>"}</ul>
        </div>
      </div>
    </article>`}function _(t,e,a,n=""){return`
    <button
      type="button"
      class="leads-stat leads-stat--filter ${n}"
      data-lead-filter="${t}"
      aria-pressed="false"
    >
      <span class="leads-stat__n">${e}</span>
      <span>${u(a)}</span>
    </button>`}function at(t){return`
    <div class="leads-stats" role="toolbar" aria-label="Фильтр заявок">
      ${_("all",t.total,"Всего","leads-stat--all")}
      ${_("hot",t.hot,"Горячие","leads-stat--hot")}
      ${_("warm",t.warm,"Тёплые","leads-stat--warm")}
      ${_("cool",t.cool,"Прохладные","leads-stat--cool")}
      ${_("cold",t.cold,"Холодные","leads-stat--cold")}
      ${_("worth_time",t.worth_time,"Стоит времени")}
      ${_("need_manager",t.need_manager,"Нужен менеджер")}
    </div>`}function nt(t){return t.applications.length?`
    ${at(t.stats)}
    <p class="leads-queue-hint" id="leads-filter-hint">
      Очередь отсортирована по «температуре лида»: срочные и горячие — выше. Нажмите на счётчик, чтобы отфильтровать.
    </p>
    <p class="leads-queue-empty" id="leads-queue-empty" hidden>Нет заявок в этой категории.</p>
    <div class="leads-queue" id="leads-queue">
      ${t.applications.map(et).join("")}
    </div>`:'<p class="admin-auth__lead">Заявок пока нет.</p>'}function st(t,e){return e==="all"?!0:e==="worth_time"?t.dataset.worthTime==="true":e==="need_manager"?t.dataset.needManager==="true":t.dataset.iceTier===e}function D(t,e){var r,o;const a=t.querySelectorAll(".lead-card");let n=0;a.forEach(l=>{const c=st(l,e);l.hidden=!c,c&&(n+=1)});const s=t.querySelector("#leads-queue-empty");s&&(s.hidden=n>0);const i=t.querySelector("#leads-filter-hint");if(i&&e!=="all"){const l=((o=(r=t.querySelector(`[data-lead-filter="${e}"]`))==null?void 0:r.textContent)==null?void 0:o.trim())??"";i.textContent=`Фильтр: ${l}. Показано ${n} из ${a.length}.`}else i&&(i.textContent="Очередь отсортирована по «температуре лида»: срочные и горячие — выше. Нажмите на счётчик, чтобы отфильтровать.")}function it(t){let e=null;const a=n=>{t.querySelectorAll("[data-lead-filter]").forEach(s=>{const i=s.dataset.leadFilter===n;s.classList.toggle("leads-stat--active",i),s.setAttribute("aria-pressed",i?"true":"false")})};t.querySelectorAll("[data-lead-filter]").forEach(n=>{n.addEventListener("click",()=>{const s=n.dataset.leadFilter;if(e===s){e=null,a(null),D(t,"all");return}e=s,a(s),D(t,s==="all"?"all":s)})})}function ot(t){t.querySelectorAll("[data-toggle-lead]").forEach(e=>{e.addEventListener("click",()=>{const a=e.dataset.toggleLead,n=document.getElementById(`lead-detail-${a}`);if(!n)return;const s=n.hasAttribute("hidden");s?n.removeAttribute("hidden"):n.setAttribute("hidden",""),e.textContent=s?"Свернуть":"Подробнее"})})}const rt=864e5,lt=12e4;function P(t){if(!t||t<0)return"—";const e=Math.floor(t/3600),a=Math.floor(t%3600/60),n=t%60;return e>0?`${e} ч ${a} мин ${n} с`:a>0?`${a} мин ${n} с`:`${n} с`}function dt(t){if(!t)return[];try{const e=JSON.parse(t);return Array.isArray(e)?e.filter(a=>typeof a.xp=="number"):[]}catch{return[]}}function ct(t){const e=[...t].sort((i,r)=>new Date(i.collected_at).getTime()-new Date(r.collected_at).getTime()),a=[];let n=[];const s=()=>{if(!n.length)return;const i=n.reduce((r,o)=>o.time_on_page>=r.time_on_page?o:r);a.push({applicationId:i.application_id,durationSec:i.time_on_page,endedAt:new Date(n[n.length-1].collected_at).getTime(),snapshot:i}),n=[]};for(const i of e){const r=new Date(i.collected_at).getTime();if(!n.length){n.push(i);continue}const o=n[n.length-1],l=r-new Date(o.collected_at).getTime(),c=i.time_on_page<o.time_on_page-3;(l>lt||c)&&s(),n.push(i)}return s(),a}function q(t,e,a,n=Date.now()){const s=n-e*rt,i=t.filter(l=>l.endedAt>=s);if(!i.length)return{label:a,avgSec:0,maxSec:0,visits:0};const r=i.map(l=>l.durationSec),o=r.reduce((l,c)=>l+c,0);return{label:a,avgSec:Math.round(o/r.length),maxSec:Math.max(...r),visits:i.length}}function ut(t){const e={};for(const a of t)if(a.buttons_clicked)try{const n=JSON.parse(a.buttons_clicked);for(const[s,i]of Object.entries(n))e[s]=(e[s]||0)+(Number(i)||0)}catch{}return Object.entries(e).map(([a,n])=>({id:a,count:n})).sort((a,n)=>n.count-a.count).slice(0,12)}function mt(t){const e=ct(t),a=Date.now(),n=[q(e,1,"За сутки",a),q(e,7,"За неделю",a),q(e,30,"За месяц",a)],s=[];for(const i of e)s.push(...dt(i.snapshot.cursor_positions));return{sessions:e,periods:n,heatmapPoints:s,topClicks:ut(t),totalSnapshots:t.length}}function ft(t,e){const a=t.getContext("2d");if(!a)return;const n=window.devicePixelRatio||1,s=t.getBoundingClientRect(),i=Math.max(s.width,320),r=Math.max(s.height,200);t.width=i*n,t.height=r*n,a.setTransform(n,0,0,n,0,0);const o=40,l=24,c=Array.from({length:l},()=>Array(o).fill(0));for(const d of e){const b=Math.min(o-1,Math.max(0,Math.floor(d.xp*o))),M=Math.min(l-1,Math.max(0,Math.floor(d.yp*l)));c[M][b]+=1}let v=0;for(const d of c)for(const b of d)v=Math.max(v,b);if(!v){a.fillStyle="rgba(0,120,212,0.08)",a.fillRect(0,0,i,r),a.fillStyle="#5c5c5c",a.font="14px Segoe UI, sans-serif",a.textAlign="center",a.fillText("Нет данных о движении курсора",i/2,r/2);return}const p=i/o,E=r/l,C=a.createLinearGradient(0,0,i,r);C.addColorStop(0,"#e8f6fd"),C.addColorStop(1,"#f5fbff"),a.fillStyle=C,a.fillRect(0,0,i,r);for(let d=0;d<l;d++)for(let b=0;b<o;b++){const M=c[d][b];if(!M)continue;const $=M/v,H=Math.min(p,E)/2*(.35+$*.85),T=b*p+p/2,A=d*E+E/2,x=a.createRadialGradient(T,A,0,T,A,H);x.addColorStop(0,`rgba(0, 120, 212, ${.15+$*.55})`),x.addColorStop(.5,`rgba(14, 165, 233, ${.08+$*.35})`),x.addColorStop(1,"rgba(14, 165, 233, 0)"),a.fillStyle=x,a.beginPath(),a.arc(T,A,H,0,Math.PI*2),a.fill(),$>.35&&(a.fillStyle=`rgba(0, 90, 158, ${.25+$*.45})`,a.beginPath(),a.arc(T,A,3+$*5,0,Math.PI*2),a.fill())}a.strokeStyle="rgba(0, 120, 212, 0.12)",a.lineWidth=1;for(let d=0;d<=o;d++)a.beginPath(),a.moveTo(d*p,0),a.lineTo(d*p,r),a.stroke();for(let d=0;d<=l;d++)a.beginPath(),a.moveTo(0,d*E),a.lineTo(i,d*E),a.stroke()}function k(t){const e=document.createElement("div");return e.textContent=t,e.innerHTML}function ht(t){return t.map(e=>`
    <article class="stats-card">
      <h3 class="stats-card__title">${k(e.label)}</h3>
      <dl class="stats-card__metrics">
        <div>
          <dt>Среднее время визита</dt>
          <dd>${k(P(e.avgSec))}</dd>
        </div>
        <div>
          <dt>Максимальное время</dt>
          <dd>${k(P(e.maxSec))}</dd>
        </div>
        <div>
          <dt>Визитов</dt>
          <dd>${e.visits}</dd>
        </div>
      </dl>
    </article>`).join("")}function pt(t){return t.length?`
    <ul class="stats-clicks">
      ${t.map(e=>`<li><span class="stats-clicks__id">${k(e.id)}</span><span class="stats-clicks__count">${e.count}</span></li>`).join("")}
    </ul>`:'<p class="stats-muted">Клики по кнопкам пока не зафиксированы.</p>'}function bt(t,e=!1){return`
    <div class="stats-modal" id="stats-modal" role="dialog" aria-modal="true" aria-labelledby="stats-modal-title">
      <div class="stats-modal__backdrop" data-close-stats></div>
      <div class="stats-modal__panel">
        <header class="stats-modal__header">
          <div>
            <h2 id="stats-modal-title" class="stats-modal__title">Статистика страницы заказа</h2>
            <p class="stats-modal__lead">Поведение пользователей на главной (форма заявки)</p>
          </div>
          <button type="button" class="stats-modal__close" data-close-stats aria-label="Закрыть">×</button>
        </header>
        <div class="stats-modal__body">
          ${e?'<p class="stats-loading">Загрузка метрик…</p>':t}
        </div>
      </div>
    </div>`}function gt(t){return`
    <p class="stats-meta">Снимков: ${t.totalSnapshots} · Сессий: ${t.sessions.length} · Точек курсора: ${t.heatmapPoints.length}</p>
    <section class="stats-section">
      <h3 class="stats-section__title">Время на странице</h3>
      <div class="stats-cards">${ht(t.periods)}</div>
    </section>
    <section class="stats-section">
      <h3 class="stats-section__title">Хит-карта курсора</h3>
      <p class="stats-muted">Яркие области — где пользователи чаще водят мышью. Координаты нормализованы к размеру окна (0–1).</p>
      <div class="stats-heatmap-wrap">
        <canvas id="stats-heatmap" class="stats-heatmap" aria-label="Хит-карта курсора"></canvas>
      </div>
    </section>
    <section class="stats-section">
      <h3 class="stats-section__title">Популярные клики</h3>
      ${pt(t.topClicks)}
    </section>
  `}function vt(t){const e=()=>t.remove();t.querySelectorAll("[data-close-stats]").forEach(n=>{n.addEventListener("click",e)});const a=n=>{n.key==="Escape"&&(e(),document.removeEventListener("keydown",a))};document.addEventListener("keydown",a)}async function _t(){const t=document.getElementById("stats-modal");t==null||t.remove();const e=document.createElement("div");e.innerHTML=bt("",!0),document.body.appendChild(e.firstElementChild);const a=document.getElementById("stats-modal");vt(a);try{const n=await X(),s=mt(n),i=a.querySelector(".stats-modal__body");i.innerHTML=gt(s);const r=document.getElementById("stats-heatmap"),o=()=>ft(r,s.heatmapPoints);o(),window.addEventListener("resize",o,{once:!0}),requestAnimationFrame(o)}catch(n){const s=a.querySelector(".stats-modal__body");s.innerHTML=`<div class="admin-msg admin-msg--error">${k(n instanceof Error?n.message:"Не удалось загрузить метрики")}</div>`}}let w="services",y=null;function g(t){const e=document.createElement("div");return e.textContent=t,e.innerHTML}function S(t,e,a){t.innerHTML=`<div class="admin-msg admin-msg--${a}">${g(e)}</div>`}function j(t,e,a,n){return`
    <div class="scene admin-root">
      <div class="scene__orb scene__orb--1" aria-hidden="true"></div>
      <div class="scene__orb scene__orb--2" aria-hidden="true"></div>
      <section class="admin-auth">
        <h1 class="admin-auth__title">${g(t)}</h1>
        <p class="admin-auth__lead">${g(e)}</p>
        <div id="auth-msg"></div>
        ${a}
        ${n}
        <p style="margin-top:20px;font-size:13px">
          <a href="/">← На сайт</a>
        </p>
      </section>
    </div>`}function yt(t){return`
    ${j("Вход в админ-панель","Autéllo Barskiy — управление услугами и заявками",`<form class="admin-form" id="login-form">
        <label>Логин <input name="login" required autocomplete="username" /></label>
        <label>Пароль <input name="password" type="password" required autocomplete="current-password" /></label>
        <button type="submit" class="admin-btn admin-btn--primary">Войти</button>
      </form>`,t?'<button type="button" class="admin-link" id="go-register">Зарегистрироваться</button>':"")}`}function $t(){return j("Регистрация администратора","Создайте первую учётную запись. После этого регистрация будет закрыта.",`<form class="admin-form" id="register-form">
      <label>Логин <input name="login" required minlength="3" autocomplete="username" /></label>
      <label>Пароль <input name="password" type="password" required minlength="8" autocomplete="new-password" /></label>
      <label>Повтор пароля <input name="password2" type="password" required minlength="8" autocomplete="new-password" /></label>
      <button type="submit" class="admin-btn admin-btn--primary">Создать администратора</button>
    </form>`,'<button type="button" class="admin-link" id="go-login">Уже есть аккаунт — войти</button>')}function wt(t){return`
    <form class="admin-service-form" id="service-form">
      <label class="admin-service-form__full">Название
        <input name="title" required value="${t?g(t.title):""}" />
      </label>
      <label class="admin-service-form__full">Стоимость
        <input name="price" required value="${t?g(t.price):""}" placeholder="50000 - 100000" />
      </label>
      <label>Порядок (sort_order)
        <input name="sort_order" type="number" value="${(t==null?void 0:t.sort_order)??0}" />
      </label>
      <label class="admin-check-row">
        <input name="is_active" type="checkbox" ${(t==null?void 0:t.is_active)!==!1?"checked":""} />
        Показывать на сайте
      </label>
      <div class="admin-service-form__full admin-actions">
        <button type="submit" class="admin-btn admin-btn--primary">${t?"Сохранить":"Добавить услугу"}</button>
        ${t?'<button type="button" class="admin-btn admin-btn--ghost" id="cancel-edit">Отмена</button>':""}
      </div>
    </form>`}function St(t){return t.length?`
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>ID</th><th>Название</th><th>Цена</th><th>Порядок</th><th>На сайте</th><th></th>
          </tr>
        </thead>
        <tbody>${t.map(a=>`
    <tr>
      <td>${a.id}</td>
      <td>${g(a.title)}</td>
      <td>${g(a.price)}</td>
      <td>${a.sort_order}</td>
      <td>${a.is_active?"Да":"Нет"}</td>
      <td class="admin-actions">
        <button type="button" class="admin-btn admin-btn--ghost admin-btn--sm" data-edit="${a.id}">Изменить</button>
        <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" data-del="${a.id}">Удалить</button>
      </td>
    </tr>`).join("")}</tbody>
      </table>
    </div>`:'<p class="admin-auth__lead">Услуг пока нет. Добавьте первую выше.</p>'}function Et(t,e,a){const n=y?e.find(s=>s.id===y):void 0;return`
    <div class="scene admin-root">
      <div class="scene__orb scene__orb--1" aria-hidden="true"></div>
      <div class="scene__orb scene__orb--2" aria-hidden="true"></div>
      <header class="admin-topbar">
        <div>
          <div class="admin-topbar__title">Админ-панель</div>
          <div class="admin-topbar__user">${g(t)}</div>
        </div>
        <div class="admin-actions">
          <button type="button" class="admin-btn admin-btn--primary" id="open-stats-btn">Статистика страницы</button>
          <a href="/" class="admin-btn admin-btn--ghost">Сайт</a>
          <button type="button" class="admin-btn admin-btn--ghost" id="logout-btn">Выйти</button>
        </div>
      </header>
      <main class="admin-main">
        <nav class="admin-tabs" role="tablist">
          <button type="button" class="admin-tab ${w==="services"?"admin-tab--active":""}" data-tab="services">Услуги</button>
          <button type="button" class="admin-tab ${w==="applications"?"admin-tab--active":""}" data-tab="applications">Заявки</button>
        </nav>
        <div id="panel-msg"></div>
        <section class="admin-panel" id="tab-services" ${w!=="services"?"hidden":""}>
          <div class="admin-panel__head">
            <h2 class="admin-panel__title">Услуги (admin_config)</h2>
          </div>
          ${wt(n)}
          <div id="services-table">${St(e)}</div>
        </section>
        <section class="admin-panel" id="tab-applications" ${w!=="applications"?"hidden":""}>
          <div class="admin-panel__head">
            <h2 class="admin-panel__title">Заявки — очередь по температуре лида</h2>
            <button type="button" class="admin-btn admin-btn--ghost admin-btn--sm" id="refresh-apps">Обновить</button>
          </div>
          <div id="applications-table">${nt(a)}</div>
        </section>
      </main>
    </div>`}function kt(t){var n;const e=document.getElementById("login-form"),a=document.getElementById("auth-msg");e==null||e.addEventListener("submit",async s=>{s.preventDefault();const i=new FormData(e);try{await z(i.get("login").trim(),i.get("password")),await h()}catch(r){S(a,r instanceof Error?r.message:"Ошибка входа","error")}}),(n=document.getElementById("go-register"))==null||n.addEventListener("click",()=>{I("register")})}function Lt(){var a;const t=document.getElementById("register-form"),e=document.getElementById("auth-msg");t==null||t.addEventListener("submit",async n=>{n.preventDefault();const s=new FormData(t),i=s.get("password"),r=s.get("password2");if(i!==r){S(e,"Пароли не совпадают","error");return}try{await J(s.get("login").trim(),i),await h()}catch(o){S(e,o instanceof Error?o.message:"Ошибка регистрации","error")}}),(a=document.getElementById("go-login"))==null||a.addEventListener("click",()=>{I("login")})}async function Mt(t){var a,n,s,i,r;(a=document.getElementById("open-stats-btn"))==null||a.addEventListener("click",()=>{_t()}),(n=document.getElementById("logout-btn"))==null||n.addEventListener("click",()=>{Z(),I("login")}),document.querySelectorAll(".admin-tab").forEach(o=>{o.addEventListener("click",async()=>{w=o.dataset.tab,await h()})});const e=document.getElementById("panel-msg");(s=document.getElementById("service-form"))==null||s.addEventListener("submit",async o=>{o.preventDefault();const l=o.target,c=new FormData(l),v={title:c.get("title").trim(),price:c.get("price").trim(),sort_order:Number(c.get("sort_order")),is_active:c.get("is_active")==="on"};try{y?await W(y,v):await U(v),y=null,await h(),S(e,"Сохранено","ok")}catch(p){S(e,p instanceof Error?p.message:"Ошибка","error")}}),(i=document.getElementById("cancel-edit"))==null||i.addEventListener("click",async()=>{y=null,await h()}),document.querySelectorAll("[data-edit]").forEach(o=>{o.addEventListener("click",async()=>{y=Number(o.dataset.edit),w="services",await h()})}),document.querySelectorAll("[data-del]").forEach(o=>{o.addEventListener("click",async()=>{const l=Number(o.dataset.del);if(confirm(`Удалить услугу #${l}?`))try{await Y(l),await h()}catch(c){S(e,c instanceof Error?c.message:"Ошибка","error")}})}),(r=document.getElementById("refresh-apps"))==null||r.addEventListener("click",()=>h())}async function I(t){const e=document.getElementById("admin-app");if(t==="login"){const a=await R();e.innerHTML=yt(a),kt(a);return}if(t==="register"){e.innerHTML=$t(),Lt();return}}async function h(){const t=document.getElementById("admin-app");if(!t)return;const e=await G();if(!e){await I("login");return}const[a,n]=await Promise.all([K(),Q()]);t.innerHTML=Et(e.login,a,n),await Mt(e.login);const s=document.getElementById("applications-table");ot(s),it(s)}h();
