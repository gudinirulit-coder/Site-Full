var z=Object.defineProperty;var G=(i,e,t)=>e in i?z(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t;var u=(i,e,t)=>G(i,typeof e!="symbol"?e+"":e,t);import"./modulepreload-polyfill-B5Qt9EMX.js";const N="/api";async function J(){const i=await fetch(`${N}/admin?active_only=true`);if(!i.ok)throw new Error("Не удалось загрузить услуги");return i.json()}async function U(i){const e=await fetch(`${N}/applications/submit`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(i)});if(!e.ok){const t=await e.json().catch(()=>({})),n=typeof t=="object"&&t&&"detail"in t?JSON.stringify(t.detail):e.statusText;throw new Error(n||"Ошибка отправки заявки")}return e.json()}const I="autello_visit_count",P="/api/behavior-metrics/";class V{constructor(){u(this,"startedAt",Date.now());u(this,"buttonClicks",{});u(this,"sectionHovers",{});u(this,"fieldsFocused",{});u(this,"cursorPositions",[]);u(this,"lastCursor",{x:0,y:0,xp:0,yp:0});u(this,"cursorSampleTimer",null);u(this,"flushTimer",null);u(this,"applicationId",0);this.initVisitCount(),this.bindGlobalClicks(),this.bindCursorTracking()}initVisitCount(){const e=Number(sessionStorage.getItem(I)||"0");sessionStorage.setItem(I,String(e+1))}bindCursorTracking(){document.addEventListener("mousemove",e=>{const t=window.innerWidth||1,n=window.innerHeight||1;this.lastCursor={x:Math.round(e.clientX),y:Math.round(e.clientY),xp:Math.round(e.clientX/t*1e3)/1e3,yp:Math.round(e.clientY/n*1e3)/1e3}})}bindGlobalClicks(){document.addEventListener("click",e=>{const t=e.target.closest("button, a, [role='button'], .service-card, [data-track]");if(!t)return;const n=this.clickKey(t);this.trackClick(n)},!0)}clickKey(e){var o;if(e.dataset.track)return e.dataset.track;if(e.dataset.serviceId)return`service_${e.dataset.serviceId}`;const t=e.name;if(t)return t;if(e.id)return e.id;const n=(o=e.textContent)==null?void 0:o.trim().slice(0,40);return n?`${e.tagName.toLowerCase()}:${n}`:e.tagName.toLowerCase()}startBehaviorSync(){this.cursorSampleTimer||this.flushTimer||(this.cursorSampleTimer=setInterval(()=>{this.cursorPositions.push({t:Math.floor((Date.now()-this.startedAt)/1e3),...this.lastCursor})},1e3),this.flushTimer=setInterval(()=>{this.flushBehaviorMetrics()},1e3),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&this.flushBehaviorMetrics(!0)}),window.addEventListener("pagehide",()=>{this.flushBehaviorMetricsBeacon()}))}stopBehaviorSync(){this.cursorSampleTimer&&clearInterval(this.cursorSampleTimer),this.flushTimer&&clearInterval(this.flushTimer),this.cursorSampleTimer=null,this.flushTimer=null}setApplicationId(e){this.applicationId=e}getTimeOnPageSeconds(){return Math.floor((Date.now()-this.startedAt)/1e3)}getButtonsClickedString(){return JSON.stringify({...this.buttonClicks})}getCursorPositionsString(){return JSON.stringify(this.cursorPositions)}buildBehaviorPayload(){return{application_id:this.applicationId,time_on_page:this.getTimeOnPageSeconds(),buttons_clicked:this.getButtonsClickedString(),cursor_positions:this.getCursorPositionsString(),return_frequency:0}}async flushBehaviorMetrics(e=!1){const t=this.buildBehaviorPayload();try{await fetch(P,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t),keepalive:e})}catch{}}flushBehaviorMetricsBeacon(){const e=this.buildBehaviorPayload(),t=new Blob([JSON.stringify(e)],{type:"application/json"});navigator.sendBeacon(P,t)}trackClick(e){this.buttonClicks[e]=(this.buttonClicks[e]||0)+1}trackFieldFocus(e){this.fieldsFocused[e]=(this.fieldsFocused[e]||0)+1,this.trackClick(`field_focus:${e}`)}trackSectionHover(e){this.sectionHovers[e]=(this.sectionHovers[e]||0)+1}bindSectionHover(e,t){t.addEventListener("mouseenter",()=>this.trackSectionHover(e))}getMetrics(e={}){return{time_on_page_seconds:this.getTimeOnPageSeconds(),button_clicks:{...this.buttonClicks},section_hovers:{...this.sectionHovers},fields_focused:{...this.fieldsFocused},cursor_positions:[...this.cursorPositions],return_visit_count:Number(sessionStorage.getItem(I)||"1"),page_url:location.href,referrer:document.referrer||null,screen:{w:window.innerWidth,h:window.innerHeight},language:navigator.language,...e}}}function R(i){const e=i.querySelector(".phone-input__field");if(!e)throw new Error("phone input not found");return e.addEventListener("input",()=>{let t=e.value.replace(/\D/g,"");(t.startsWith("7")||t.startsWith("8"))&&(t=t.slice(1)),e.value=t.slice(0,10)}),e.addEventListener("paste",t=>{var d;t.preventDefault();let o=(((d=t.clipboardData)==null?void 0:d.getData("text"))||"").replace(/\D/g,"");(o.startsWith("7")||o.startsWith("8"))&&(o=o.slice(1)),e.value=o.slice(0,10)}),e}function K(i){let e=i.value.replace(/\D/g,"");return(e.startsWith("7")||e.startsWith("8"))&&(e=e.slice(1)),`+7${e.slice(0,10)}`}function X(i){i.value=""}const Y=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;function Q(i,e,t=[]){if(!D(i,"name").value.trim())return{id:"name",message:"Укажите имя"};if(e.value.replace(/\D/g,"").length<10)return{id:"phone",message:"Введите номер полностью — 10 цифр после +7"};const d=D(i,"email").value.trim();return d?Y.test(d)?t.length?Z(i,"preferred_contact_method").value?null:{id:"preferred_contact_method",message:"Выберите способ связи"}:{id:"services-summary",message:"Выберите хотя бы одну услугу"}:{id:"email",message:"Укажите корректный адрес почты"}:{id:"email",message:"Укажите почту"}}function D(i,e){return i.elements.namedItem(e)}function Z(i,e){return i.elements.namedItem(e)}function M(i,e){var n,o,d,g,y;if(i.querySelectorAll(".field--invalid").forEach(S=>{S.classList.remove("field--invalid")}),!e)return;const t=document.getElementById(e);(n=t==null?void 0:t.closest(".field"))==null||n.classList.add("field--invalid"),e==="phone"&&((d=(o=document.getElementById("phone-wrap"))==null?void 0:o.closest(".field"))==null||d.classList.add("field--invalid")),e==="services-summary"&&((g=document.getElementById("services-field"))==null||g.classList.add("field--invalid"),(y=document.querySelector(".services-pane"))==null||y.scrollIntoView({behavior:"smooth",block:"nearest"})),t==null||t.focus()}const h=5e4,B=5e6,ee=5e4,v=new V;v.startBehaviorSync();function f(i){return new Intl.NumberFormat("ru-RU",{style:"currency",currency:"RUB",maximumFractionDigits:0}).format(i)}function te(i){return i.length?i.map(e=>`
    <article class="service-card" role="listitem" data-service-id="${e.id}" data-track="service_${e.id}" title="${C(e.title)}" tabindex="0" aria-pressed="false">
      <span class="service-card__check" aria-hidden="true"></span>
      <h3 class="service-card__title">${C(e.title)}</h3>
      <p class="service-card__price">${C(e.price)}</p>
    </article>`).join(""):`
      <div class="services-empty">
        <span class="services-empty__icon" aria-hidden="true">◇</span>
        <p>Список услуг обновляется. Вы можете оставить заявку — мы уточним детали при связи.</p>
      </div>`}function C(i){const e=document.createElement("div");return e.textContent=i,e.innerHTML}function b(i){return Number(i)}function ie(i){return i.map(e=>({...e,id:b(e.id)})).sort((e,t)=>e.sort_order-t.sort_order||e.id-t.id)}function T(i,e){const t=document.getElementById("toast");t&&(t.textContent=i,t.className=`toast toast--${e} toast--visible`,setTimeout(()=>t.classList.remove("toast--visible"),5e3))}function se(i){const e=ie(i),t=document.getElementById("app");if(!t)return;t.innerHTML=`
    <div class="scene">
      <div class="scene__orb scene__orb--1" aria-hidden="true"></div>
      <div class="scene__orb scene__orb--2" aria-hidden="true"></div>
      <div class="scene__orb scene__orb--3" aria-hidden="true"></div>
      <div class="scene__orb scene__orb--4" aria-hidden="true"></div>

    <div class="shell">
      <header class="site-brand" data-section="hero">
        <div class="site-brand__inner">
          <div class="site-brand__row">
            <span class="site-brand__logo" aria-hidden="true"></span>
            <div class="site-brand__titles">
              <h1 class="site-brand__name">Autéllo Barskiy</h1>
              <p class="site-brand__slogan">Премиальный уход за вашим автомобилем</p>
            </div>
          </div>
          <p class="site-brand__lead">
            Детейлинг, сервис и сопровождение премиум-класса. Оставьте заявку — выберите одну или несколько услуг слева.
          </p>
        </div>
      </header>

      <main class="workspace">
        <section class="card services-pane" data-section="services" aria-labelledby="services-heading">
          <div class="card__header">
            <h2 id="services-heading" class="card__title">Услуги</h2>
            <p class="card__subtitle">Можно выбрать несколько — нажмите повторно, чтобы снять</p>
          </div>
          <div class="services-scroll">
            <div class="services-grid" role="list">${te(e)}</div>
          </div>
        </section>

        <section class="card form-pane" data-section="form">
          <div class="card__header">
            <h2 class="card__title">Заявка</h2>
            <p class="card__subtitle">Поля со звёздочкой обязательны. Данные не покидают сервер.</p>
          </div>

          <form id="lead-form" class="form">
            <div class="form-grid">
              <div class="field">
                <label for="name">Имя <span class="req">*</span></label>
                <input id="name" name="name" type="text" required maxlength="120" autocomplete="name" />
              </div>
              <div class="field">
                <label for="phone">Телефон <span class="req">*</span></label>
                <div class="phone-input" id="phone-wrap">
                  <span class="phone-input__prefix" aria-hidden="true">+7</span>
                  <input
                    id="phone"
                    name="phone"
                    class="phone-input__field"
                    type="tel"
                    inputmode="numeric"
                    required
                    maxlength="10"
                    minlength="10"
                    autocomplete="tel-national"
                    placeholder="912 345 67 89"
                    aria-describedby="phone-hint"
                  />
                </div>
                <span id="phone-hint" class="field-hint">10 цифр после +7</span>
              </div>

              <div class="field">
                <label for="email">Почта <span class="req">*</span></label>
                <input id="email" name="email" type="email" required maxlength="255" autocomplete="email" />
              </div>
              <div class="field">
                <label for="preferred_contact_method">Способ связи <span class="req">*</span></label>
                <div class="select-wrap">
                  <select id="preferred_contact_method" name="preferred_contact_method" required class="select-fluent">
                    <option value="">Выберите…</option>
                    <option value="Telegram">Telegram</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Телефон">Телефон</option>
                    <option value="Email">Email</option>
                  </select>
                </div>
              </div>

              <div class="field field--full" id="services-field">
                <label for="services-summary">Выбранные услуги <span class="req">*</span></label>
                <p id="services-summary" class="services-summary" role="status">
                  Не выбрано — отметьте услуги в списке слева
                </p>
              </div>

              <div class="form-section-head field--full">
                <h3 class="form-section__title">О проекте</h3>
                <p class="form-section__hint">Помогает быстрее подобрать решение и менеджера</p>
              </div>
              <div class="field">
                <label for="business_niche">Ниша / тип клиента</label>
                <div class="select-wrap">
                  <select id="business_niche" name="business_niche" class="select-fluent">
                    <option value="">Не указано</option>
                    <option value="Частное лицо">Частное лицо</option>
                    <option value="Малый бизнес / автосервис">Малый бизнес / автосервис</option>
                    <option value="Корпоративный автопарк">Корпоративный автопарк</option>
                    <option value="Премиум автодилер">Премиум автодилер</option>
                    <option value="Ивент и свадебный прокат">Ивент и свадебный прокат</option>
                    <option value="VIP / люкс коллекционеры">VIP / люкс коллекционеры</option>
                    <option value="Автоклуб">Автоклуб</option>
                    <option value="Другое">Другое</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="company_size">Масштаб</label>
                <div class="select-wrap">
                  <select id="company_size" name="company_size" class="select-fluent">
                    <option value="">Не указано</option>
                    <option value="Физлицо">Физлицо</option>
                    <option value="Малый (до 10 авто)">Малый (до 10 авто)</option>
                    <option value="Средняя (10–50)">Средняя (10–50)</option>
                    <option value="Крупная (50+ авто)">Крупная (50+ авто)</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="task_volume">Объём задачи</label>
                <div class="select-wrap">
                  <select id="task_volume" name="task_volume" class="select-fluent">
                    <option value="">Не указано</option>
                    <option value="Минимальный">Минимальный</option>
                    <option value="Низкий">Низкий</option>
                    <option value="Средний">Средний</option>
                    <option value="Высокий">Высокий</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="contact_role">Ваша роль</label>
                <div class="select-wrap">
                  <select id="contact_role" name="contact_role" class="select-fluent">
                    <option value="">Не указано</option>
                    <option value="Владелец / собственник">Владелец / собственник</option>
                    <option value="Генеральный директор">Генеральный директор</option>
                    <option value="Руководитель">Руководитель</option>
                    <option value="Менеджер">Менеджер</option>
                    <option value="Организатор мероприятий">Организатор мероприятий</option>
                    <option value="Другое">Другое</option>
                  </select>
                </div>
              </div>
              <div class="field field--full">
                <label for="deadline">Желаемый срок</label>
                <div class="select-wrap">
                  <select id="deadline" name="deadline" class="select-fluent">
                    <option value="">Не указано</option>
                    <option value="Срочно — в ближайшие дни">Срочно — в ближайшие дни</option>
                    <option value="В течение 2 недель">В течение 2 недель</option>
                    <option value="В течение месяца">В течение месяца</option>
                    <option value="Через 1–2 месяца">Через 1–2 месяца</option>
                    <option value="Пока присматриваюсь">Пока присматриваюсь</option>
                  </select>
                </div>
              </div>

              <div class="field field--full budget-block">
                <label for="budget">Бюджет <span class="req">*</span></label>
                <div class="budget-row">
                  <span class="budget-value" id="budget-display">${f(h)}</span>
                </div>
                <div class="budget-slider">
                  <input
                    id="budget"
                    name="budget"
                    type="range"
                    min="${h}"
                    max="${B}"
                    step="${ee}"
                    value="${h}"
                    data-track="budget_slider"
                    aria-valuemin="${h}"
                    aria-valuemax="${B}"
                  />
                </div>
                <div class="budget-labels">
                  <span>${f(h)}</span>
                  <span>${f(B)}</span>
                </div>
              </div>

              <div class="field field--full">
                <label for="comments">Комментарии</label>
                <textarea id="comments" name="comments" rows="3" placeholder="Дополнительные пожелания"></textarea>
              </div>
            </div>

            <footer class="form-footer">
              <button type="submit" class="btn-primary" data-track="submit">Отправить заявку</button>
            </footer>
          </form>
        </section>
      </main>

      <footer class="page-footer">
        <span>Конфиденциальность контура</span>
        <span class="page-footer__dot" aria-hidden="true">·</span>
        <span>Доступ к данным только через защищённый backend</span>
      </footer>
    </div>
    </div>

    <div id="toast" class="toast" role="status" aria-live="polite"></div>
  `,document.querySelectorAll("[data-section]").forEach(s=>{v.bindSectionHover(s.getAttribute("data-section"),s)});const n=new Set,o=document.getElementById("services-summary"),d=document.getElementById("services-field");function g(){return e.filter(s=>n.has(b(s.id)))}function y(){const s=g();if(!s.length){o.textContent="Не выбрано — отметьте услуги в списке слева",o.classList.remove("services-summary--active");return}o.classList.add("services-summary--active"),o.textContent=s.map(a=>`${a.title} (${a.price})`).join(" · ")}function S(){document.querySelectorAll(".service-card[data-service-id]").forEach(s=>{const a=s,l=b(a.dataset.serviceId??""),c=n.has(l);a.classList.toggle("service-card--selected",c),a.setAttribute("aria-pressed",c?"true":"false")}),y(),d.classList.remove("field--invalid")}function q(s){const a=b(s);n.has(a)?n.delete(a):n.add(a),S(),v.trackClick(`service_toggle_${s}`)}function F(){n.clear(),S()}document.querySelectorAll(".service-card[data-service-id]").forEach(s=>{const a=()=>q(Number(s.dataset.serviceId));s.addEventListener("click",a),s.addEventListener("keydown",l=>{(l.key==="Enter"||l.key===" ")&&(l.preventDefault(),a())})});const H=document.getElementById("phone-wrap"),k=R(H),p=document.getElementById("budget"),L=document.getElementById("budget-display");function w(){const s=Number(p.min),a=Number(p.max),l=Number(p.value),c=(l-s)/(a-s)*100;p.style.setProperty("--budget-pct",`${c}%`),p.setAttribute("aria-valuenow",String(l))}function O(){L.textContent=f(Number(p.value)),w(),v.trackClick("budget_slider")}p.addEventListener("input",O),w(),document.querySelectorAll("#lead-form input, #lead-form textarea, #lead-form select").forEach(s=>{s.addEventListener("focus",()=>{const a=s.name;a&&v.trackFieldFocus(a)}),s.addEventListener("input",()=>{var a;(a=s.closest(".field"))==null||a.classList.remove("field--invalid")}),s.addEventListener("change",()=>{var a;(a=s.closest(".field"))==null||a.classList.remove("field--invalid")})});const m=document.getElementById("lead-form");m.addEventListener("submit",async s=>{var $,x;s.preventDefault();const a=m.querySelector(".btn-primary"),l=Q(m,k,[...n]);if(l){M(m,l.id),T(l.message,"error");return}M(m,null),a.disabled=!0;const c=new FormData(m),W=(($=c.get("comments"))==null?void 0:$.trim())||null,E=g().map(r=>({id:b(r.id),title:r.title,price:r.price})),_=r=>{var A;return((A=c.get(r))==null?void 0:A.trim())||null},j={application:{name:c.get("name").trim(),phone:K(k),email:c.get("email").trim(),budget:f(Number(c.get("budget"))),preferred_contact_method:c.get("preferred_contact_method"),comments:W,selected_services:E,business_niche:_("business_niche"),company_size:_("company_size"),task_volume:_("task_volume"),contact_role:_("contact_role"),deadline:_("deadline")},behavior:{metrics:v.getMetrics({selected_service_ids:E.map(r=>r.id),selected_service_titles:E.map(r=>r.title)})}};try{const r=await U(j);(x=r==null?void 0:r.application)!=null&&x.id&&(v.setApplicationId(r.application.id),v.flushBehaviorMetrics(!0)),T("Заявка принята. Мы свяжемся с вами в ближайшее время.","success"),m.reset(),X(k),F(),p.value=String(h),L.textContent=f(h),w()}catch(r){T(r instanceof Error?r.message:"Не удалось отправить заявку","error")}finally{a.disabled=!1}})}async function ae(){let i=[];try{i=await J()}catch{i=[]}se(i)}ae();
