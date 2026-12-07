/* Lumen — organização pessoal com assistente local e conexão opcional ao Ollama. */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const STORAGE_KEY = 'lumen-workspace-v1';
  const ICONS = {
    home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    'check-square':'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 12 3 3 7-7"/>',
    activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    'file-text':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
    sparkles:'<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1zM5 2l.7 1.8L7.5 4.5l-1.8.7L5 7l-.7-1.8-1.8-.7 1.8-.7z"/>',
    'shield-check':'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/>',
    'more-horizontal':'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    'calendar-days':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
    'arrow-up-right':'<path d="M7 17 17 7M7 7h10v10"/>','arrow-right':'<path d="M5 12h14m-7-7 7 7-7 7"/>',
    'layers':'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    'check-circle':'<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
    'chart-no-axes-column-increasing':'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    'plus-circle':'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    'chevron-left':'<path d="m15 18-6-6 6-6"/>','chevron-right':'<path d="m9 18 6-6-6-6"/>',
    x:'<path d="m18 6-12 12M6 6l12 12"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    pencil:'<path d="m16 4 4 4L8 20H4v-4zM14 6l4 4"/>',trash:'<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>',
    'check':'<path d="m5 12 4 4L19 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
  };
  function icon(name) { return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.sparkles}</svg>`; }
  $$('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });

  const today = () => dateKey(new Date());
  function dateKey(date) { const d = new Date(date); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
  function parseDate(key) { if (!key) return null; const [y,m,d] = key.split('-').map(Number); return new Date(y,m-1,d,12); }
  function shiftDate(key, amount) { const d = parseDate(key); d.setDate(d.getDate()+amount); return dateKey(d); }
  function formatDate(key, options = { day:'2-digit', month:'short' }) { const d = parseDate(key); return d ? new Intl.DateTimeFormat('pt-BR',options).format(d) : 'Sem data'; }
  function weekdayShort(date) { return new Intl.DateTimeFormat('pt-BR',{weekday:'short'}).format(date).replace('.','').slice(0,3); }
  function uid() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`; }
  function escapeHTML(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function defaultState() { return {tasks:[],habits:[],notes:[],messages:[],createdAt:new Date().toISOString()}; }
  let state;
  try { state = {...defaultState(), ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')}; }
  catch { state = defaultState(); }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); renderAll(); }
  let currentPage = 'home';
  let taskFilter = 'all';
  let taskSort = 'date';
  let editingTaskId = null;
  let editingHabitId = null;
  let calendarMonth = new Date(new Date().getFullYear(),new Date().getMonth(),1);
  let selectedCalendarDay = today();
  let aiConnected = false;
  let chatBusy = false;

  function toast(message) {
    const el = document.createElement('div'); el.className = 'toast'; el.textContent = message;
    $('#toastRegion').append(el); setTimeout(() => el.remove(), 2900);
  }
  function setPage(page) {
    currentPage = page;
    $$('.page').forEach(p => p.classList.toggle('active',p.id === `page-${page}`));
    $$('.nav-item[data-page]').forEach(b => b.classList.toggle('active',b.dataset.page === page));
    const labels = {home:'Visão geral',tasks:'Tarefas',habits:'Hábitos',calendar:'Agenda',notes:'Anotações',assistant:'Conversar com Lumen'};
    $('#breadcrumbCurrent').textContent = labels[page] || 'Visão geral';
    $('#sidebar').classList.remove('open');
    if (page === 'calendar') renderCalendar();
    if (page === 'assistant') $('#chatInput').focus({preventScroll:true});
    renderAll();
  }
  $$('[data-page]').forEach(btn => btn.addEventListener('click',() => setPage(btn.dataset.page)));
  $$('[data-go]').forEach(btn => btn.addEventListener('click',() => setPage(btn.dataset.go)));
  $('#mobileMenu').addEventListener('click',() => $('#sidebar').classList.toggle('open'));
  document.addEventListener('click',e => { if (window.innerWidth <= 760 && $('#sidebar').classList.contains('open') && !$('#sidebar').contains(e.target) && !$('#mobileMenu').contains(e.target)) $('#sidebar').classList.remove('open'); });

  function updateDateHeader() {
    const now = new Date();
    $('#currentDate').textContent = new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'}).format(now);
    const hour = now.getHours();
    $('#todayLabel').textContent = hour < 12 ? 'SEU DIA, EM FOCO · BOM DIA' : hour < 18 ? 'SEU DIA, EM FOCO · BOA TARDE' : 'SEU DIA, EM FOCO · BOA NOITE';
  }
  function taskIsDoneToday(t) { return t.done && t.completedAt === today(); }
  function sortedTasks(tasks) {
    const copy = [...tasks];
    if (taskSort === 'priority') { const rank={high:0,medium:1,low:2}; return copy.sort((a,b)=>(rank[a.priority]??1)-(rank[b.priority]??1) || (a.due||'9999').localeCompare(b.due||'9999')); }
    if (taskSort === 'created') return copy.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    return copy.sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999') || Number(a.done)-Number(b.done));
  }
  function taskRow(t, compact=false) {
    const overdue = !t.done && t.due && t.due < today();
    return `<div class="${compact?'today-task-row':'task-row'} ${t.done?'task-done':''}" data-task-row="${escapeHTML(t.id)}">
      <button class="task-check ${t.done?'checked':''}" data-action="toggle-task" data-id="${escapeHTML(t.id)}" aria-label="${t.done?'Reabrir':'Concluir'} tarefa">${t.done?icon('check'):''}</button>
      <div class="${compact?'today-task-copy':'task-row-main'}"><strong>${escapeHTML(t.title)}</strong>${compact?`<small>${t.due===today()?'Para hoje':t.due?`Até ${formatDate(t.due)}`:'Sem data'}${overdue?' · Atrasada':''}</small>`:(t.description?`<p>${escapeHTML(t.description)}</p>`:'')}</div>
      ${compact?`<span class="task-priority ${t.priority||'medium'}" title="Prioridade ${t.priority||'medium'}"></span>`:`<div class="task-row-meta"><span class="priority-label ${t.priority||'medium'}"><i></i>${({high:'Alta',medium:'Normal',low:'Baixa'})[t.priority||'medium']}</span><span>${t.due?formatDate(t.due,{day:'2-digit',month:'short',year:'numeric'}):'Sem data'}${overdue?' · Atrasada':''}</span></div><div class="task-row-actions"><button class="small-action" data-action="edit-task" data-id="${escapeHTML(t.id)}" aria-label="Editar tarefa">${icon('pencil')}</button><button class="small-action" data-action="delete-task" data-id="${escapeHTML(t.id)}" aria-label="Excluir tarefa">${icon('trash')}</button></div>`}
    </div>`;
  }
  function emptyState(title,body,actionText,action) { return `<div class="empty-state"><div class="empty-icon">${icon('sparkles')}</div><h3>${title}</h3><p>${body}</p>${actionText?`<button class="primary-button" data-action="${action}">${icon('plus')} ${actionText}</button>`:''}</div>`; }

  function renderHome() {
    const open = state.tasks.filter(t=>!t.done).length;
    const doneToday = state.tasks.filter(taskIsDoneToday).length;
    const habitsDone = state.habits.filter(h=>(h.completedDates||[]).includes(today())).length;
    const percentage = state.tasks.length ? Math.round(state.tasks.filter(taskIsDoneToday).length / Math.max(1,state.tasks.filter(t=>t.due===today() || taskIsDoneToday(t)).length) * 100) : 0;
    $('#openStat').textContent = open;
    $('#doneStat').textContent = doneToday;
    $('#habitStat').textContent = habitsDone;
    $('#habitTotal').textContent = ` / ${state.habits.length}`;
    $('#progressStat').innerHTML = `${percentage}<small>%</small>`;
    $('#miniRing').style.background = `conic-gradient(#8adfff ${percentage*3.6}deg,#283c50 0deg)`;
    $('#navTaskCount').textContent = open;
    const todayTasks = sortedTasks(state.tasks.filter(t=>!t.done && (t.due===today() || !t.due || t.due<today()))).slice(0,4);
    $('#todayTaskList').innerHTML = todayTasks.length ? todayTasks.map(t=>taskRow(t,true)).join('') : emptyState('Tudo em ordem por aqui','Adicione uma tarefa ou escolha uma pequena prioridade para começar.','Criar tarefa','new-task');
    const habits = state.habits.slice(0,4);
    $('#homeHabits').innerHTML = habits.length ? habits.map(h=>{
      const done=(h.completedDates||[]).includes(today());
      return `<div class="home-habit-row"><span class="habit-glyph">${escapeHTML(h.emoji||'✦')}</span><div class="home-habit-copy"><strong>${escapeHTML(h.title)}</strong><small>${done?'Feito hoje':'Um passo de cada vez'}</small></div><button class="habit-toggle ${done?'done':''}" data-action="toggle-habit" data-id="${escapeHTML(h.id)}" aria-label="Marcar hábito">${done?icon('check'):''}</button></div>`;
    }).join('') : emptyState('Comece com um hábito','Pequenas ações repetidas ajudam a criar ritmo.','Criar hábito','new-habit');
    const bars = [];
    let total=0;
    for(let i=6;i>=0;i--){const key=shiftDate(today(),-i);const count=state.tasks.filter(t=>t.done&&t.completedAt===key).length;total+=count;bars.push({key,count});}
    const max=Math.max(1,...bars.map(b=>b.count));
    $('#weekChart').innerHTML = bars.map(b=>`<div class="week-day ${b.key===today()?'today':''}"><div class="week-bar-wrap"><div class="week-bar" style="height:${Math.max(4,(b.count/max)*100)}%" title="${b.count} concluídas"></div></div><span>${weekdayShort(parseDate(b.key))}</span></div>`).join('');
    $('#weekTotal').textContent = `${total} ${total===1?'concluída':'concluídas'}`;
  }

  function renderTasks() {
    const filtered = state.tasks.filter(t=>taskFilter==='all'?true:taskFilter==='pending'?!t.done:t.done);
    $('#allCount').textContent=state.tasks.length;
    $('#pendingCount').textContent=state.tasks.filter(t=>!t.done).length;
    $('#completedCount').textContent=state.tasks.filter(t=>t.done).length;
    const q=($('#globalSearch')?.value||'').trim().toLowerCase();
    const matches=sortedTasks(filtered.filter(t=>!q||`${t.title} ${t.description||''}`.toLowerCase().includes(q)));
    const groups=new Map();
    matches.forEach(t=>{const k=t.done?'Concluídas':t.due===today()?'Para hoje':t.due&&t.due<today()?'Atrasadas':t.due?` ${formatDate(t.due,{day:'2-digit',month:'long'})}`:'Sem data';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t);});
    $('#tasksContainer').innerHTML = matches.length ? [...groups.entries()].map(([name,items])=>`<section class="task-group"><div class="task-group-title">${escapeHTML(name.toUpperCase().trim())}<span>${items.length}</span></div>${items.map(t=>taskRow(t,false)).join('')}</section>`).join('') : emptyState(q?'Nenhum resultado encontrado':taskFilter==='done'?'Ainda não há tarefas concluídas':'Sua lista está livre','Adicione sua primeira tarefa. Você pode definir data e prioridade para manter tudo claro.','Nova tarefa','new-task');
  }
  function renderHabits() {
    const total=state.habits.length, done=state.habits.filter(h=>(h.completedDates||[]).includes(today())).length, pct=total?Math.round(done/total*100):0;
    const q=($('#globalSearch')?.value||'').trim().toLowerCase();
    const visibleHabits=state.habits.filter(h=>!q||`${h.title} ${h.description||''}`.toLowerCase().includes(q));
    $('#habitSummary').innerHTML=`<div class="habit-summary-ring" style="--progress:${pct*3.6}deg"><strong>${pct}%</strong></div><div class="habit-summary-copy"><strong>${done===total&&total?'Todos os hábitos concluídos.':total?'Seu ritmo está sendo construído.':'Comece com algo pequeno.'}</strong><p>${done} de ${total} ${total===1?'hábito concluído':'hábitos concluídos'} hoje. O progresso acontece na repetição.</p></div><span class="habit-summary-count">${done}/${total}</span>`;
    $('#habitGrid').innerHTML=visibleHabits.length?visibleHabits.map(h=>{const completed=(h.completedDates||[]).includes(today());const streak=habitStreak(h);return `<article class="habit-card"><div class="habit-card-top"><span class="habit-card-icon">${escapeHTML(h.emoji||'✦')}</span><div class="habit-card-actions"><button class="small-action" data-action="edit-habit" data-id="${escapeHTML(h.id)}" aria-label="Editar hábito">${icon('pencil')}</button><button class="small-action" data-action="delete-habit" data-id="${escapeHTML(h.id)}" aria-label="Excluir hábito">${icon('trash')}</button></div></div><h3>${escapeHTML(h.title)}</h3><p>${escapeHTML(h.description||'Um pequeno compromisso com você.')}</p><div class="habit-card-bottom"><span class="habit-streak">${streak} ${streak===1?'DIA':'DIAS'} DE SEQUÊNCIA</span><button class="habit-check-button ${completed?'done':''}" data-action="toggle-habit" data-id="${escapeHTML(h.id)}">${completed?icon('check'):icon('plus')} ${completed?'Feito hoje':'Marcar como feito'}</button></div></article>`;}).join(''):emptyState(q?'Nenhum hábito encontrado':'Nenhum hábito cadastrado',q?'Tente outro termo de busca.':'Escolha uma ação pequena e realista para repetir.','Criar primeiro hábito','new-habit');
  }
  function habitStreak(h) { const dates=new Set(h.completedDates||[]);let streak=0;let key=today();while(dates.has(key)){streak++;key=shiftDate(key,-1);}return streak; }

  function renderCalendar() {
    const y=calendarMonth.getFullYear(),m=calendarMonth.getMonth();
    $('#calendarMonth').textContent=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(calendarMonth);
    const first=new Date(y,m,1), start=new Date(y,m,1-first.getDay());
    const cells=[];
    ['DOM','SEG','TER','QUA','QUI','SEX','SÁB'].forEach(d=>cells.push(`<div class="calendar-weekday">${d}</div>`));
    for(let i=0;i<42;i++){
      const d=new Date(start);d.setDate(start.getDate()+i);const key=dateKey(d);const inMonth=d.getMonth()===m;const items=state.tasks.filter(t=>t.due===key);const marks=items.slice(0,4).map(t=>`<i class="${t.priority==='high'?'high':''}"></i>`).join('');
      cells.push(`<button class="calendar-cell ${inMonth?'':'muted'} ${key===today()?'today':''} ${key===selectedCalendarDay?'selected':''}" data-calendar-day="${key}"><span class="calendar-day-number">${d.getDate()}</span><span class="calendar-dots">${marks}</span></button>`);
    }
    $('#calendarGrid').innerHTML=cells.join('');
    const selected=parseDate(selectedCalendarDay);$('#selectedDayTitle').textContent=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'}).format(selected);
    const dayTasks=state.tasks.filter(t=>t.due===selectedCalendarDay);
    $('#selectedDayTasks').innerHTML=dayTasks.length?dayTasks.map(t=>`<div class="selected-task"><button class="task-check ${t.done?'checked':''}" data-action="toggle-task" data-id="${escapeHTML(t.id)}">${t.done?icon('check'):''}</button><div><strong style="${t.done?'text-decoration:line-through;color:#78899c':''}">${escapeHTML(t.title)}</strong><small>${({high:'Prioridade alta',medium:'Prioridade normal',low:'Prioridade baixa'})[t.priority||'medium']}</small></div></div>`).join(''):`<div class="selected-empty">Nenhuma tarefa para esta data.<br />Um espaço livre também faz parte de uma boa agenda.</div>`;
  }
  function renderNotes() {
    const q=($('#globalSearch')?.value||'').trim().toLowerCase();const notes=state.notes.filter(n=>!q||`${n.title} ${n.body}`.toLowerCase().includes(q));
    $('#notesGrid').innerHTML=notes.length?notes.map(n=>`<article class="note-card"><div class="habit-card-actions note-actions"><button class="small-action" data-action="edit-note" data-id="${escapeHTML(n.id)}" aria-label="Editar anotação">${icon('pencil')}</button><button class="small-action" data-action="delete-note" data-id="${escapeHTML(n.id)}" aria-label="Excluir anotação">${icon('trash')}</button></div><h3>${escapeHTML(n.title)}</h3><p>${escapeHTML(n.body)}</p><small>${formatDate(n.updatedAt||today(),{day:'2-digit',month:'short',year:'numeric'})}</small></article>`).join(''):emptyState(q?'Nenhuma anotação encontrada':'Ainda não há anotações','Guarde aqui uma ideia, um lembrete ou algo que queira desenvolver depois.','Nova anotação','new-note');
  }
  function renderAll() {
    updateDateHeader();renderHome();renderTasks();renderHabits();renderNotes();if(currentPage==='calendar')renderCalendar();
  }

  function openModal(type='task',id=null) {
    editingTaskId=type==='task'?id:null;editingHabitId=type==='habit'?id:null;
    const modal=$('#modalBackdrop'),taskForm=$('#taskForm');
    const oldDynamic=$('#dynamicForm');if(oldDynamic)oldDynamic.remove();
    taskForm.classList.toggle('hidden',type!=='task');
    $('#modalKicker').textContent=type==='task'?'ORGANIZAÇÃO':type==='habit'?'CONSISTÊNCIA':'CAPTURA DE IDEIAS';
    const existing=type==='task'?state.tasks.find(t=>t.id===id):type==='habit'?state.habits.find(h=>h.id===id):state.notes.find(n=>n.id===id);
    $('#modalTitle').textContent=type==='task'?(existing?'Editar tarefa':'Nova tarefa'):type==='habit'?(existing?'Editar hábito':'Novo hábito'):(existing?'Editar anotação':'Nova anotação');
    if(type==='task'){
      $('#taskTitle').value=existing?.title||'';$('#taskDescription').value=existing?.description||'';$('#taskDue').value=existing?.due||today();$('#taskPriority').value=existing?.priority||'medium';
      $('#taskSaveButton').innerHTML=`Salvar tarefa ${icon('arrow-right')}`;
    }else{
      const form=document.createElement('form');form.id='dynamicForm';form.className='modal-form';
      if(type==='habit'){
        form.innerHTML=`<label class="field-label" for="habitTitle">Qual hábito deseja construir?</label><input id="habitTitle" class="form-control" maxlength="70" placeholder="Ex.: Ler por 10 minutos" required /><label class="field-label" for="habitEmoji">Símbolo <span>OPCIONAL · UM EMOJI</span></label><input id="habitEmoji" class="form-control" maxlength="4" placeholder="✦" /><label class="field-label" for="habitDescription">Descrição <span>OPCIONAL</span></label><input id="habitDescription" class="form-control" maxlength="120" placeholder="Uma pequena ação diária..." /><div class="modal-actions"><button type="button" class="secondary-button" data-close-modal>Cancelar</button><button type="submit" class="primary-button">Salvar hábito ${icon('arrow-right')}</button></div>`;
        form.querySelector('#habitTitle').value=existing?.title||'';form.querySelector('#habitEmoji').value=existing?.emoji||'';form.querySelector('#habitDescription').value=existing?.description||'';
      }else{
        form.innerHTML=`<label class="field-label" for="noteTitle">Título</label><input id="noteTitle" class="form-control" maxlength="70" placeholder="Dê um nome para sua ideia" required /><label class="field-label" for="noteBody">Sua anotação</label><textarea id="noteBody" class="form-control" rows="6" maxlength="3000" placeholder="Escreva livremente..." required></textarea><div class="modal-actions"><button type="button" class="secondary-button" data-close-modal>Cancelar</button><button type="submit" class="primary-button">Salvar anotação ${icon('arrow-right')}</button></div>`;
        form.querySelector('#noteTitle').value=existing?.title||'';form.querySelector('#noteBody').value=existing?.body||'';
      }
      $('#taskForm').after(form);
      form.addEventListener('submit',e=>{e.preventDefault();if(type==='habit'){
        const item={id:id||uid(),title:$('#habitTitle').value.trim(),emoji:$('#habitEmoji').value.trim()||'✦',description:$('#habitDescription').value.trim(),completedDates:existing?.completedDates||[],createdAt:existing?.createdAt||new Date().toISOString()};
        if(!item.title)return;if(existing)state.habits=state.habits.map(h=>h.id===id?item:h);else state.habits.push(item);toast(existing?'Hábito atualizado.':'Hábito criado.');
      }else{
        const item={id:id||uid(),title:$('#noteTitle').value.trim(),body:$('#noteBody').value.trim(),updatedAt:today(),createdAt:existing?.createdAt||new Date().toISOString()};if(!item.title||!item.body)return;if(existing)state.notes=state.notes.map(n=>n.id===id?item:n);else state.notes.unshift(item);toast(existing?'Anotação atualizada.':'Anotação salva.');
      }closeModal();save();});
    }
    modal.classList.remove('hidden');setTimeout(()=>$(type==='task'?'#taskTitle':type==='habit'?'#habitTitle':'#noteTitle').focus(),60);
  }
  function closeModal(){ $('#modalBackdrop').classList.add('hidden');$('#taskForm').classList.remove('hidden');const d=$('#dynamicForm');if(d)d.remove(); }
  $('#modalClose').addEventListener('click',closeModal);$('#modalCancel').addEventListener('click',closeModal);$('#modalBackdrop').addEventListener('click',e=>{if(e.target===$('#modalBackdrop'))closeModal();});
  document.addEventListener('click',e=>{if(e.target.closest('[data-close-modal]'))closeModal();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();$('#searchBar').classList.add('hidden');}});
  $('#taskForm').addEventListener('submit',e=>{
    e.preventDefault();const title=$('#taskTitle').value.trim();if(!title)return;
    const existing=state.tasks.find(t=>t.id===editingTaskId);
    const item={id:editingTaskId||uid(),title,description:$('#taskDescription').value.trim(),due:$('#taskDue').value,priority:$('#taskPriority').value,done:existing?.done||false,completedAt:existing?.completedAt||null,createdAt:existing?.createdAt||new Date().toISOString()};
    if(existing)state.tasks=state.tasks.map(t=>t.id===editingTaskId?item:t);else state.tasks.push(item);
    closeModal();save();toast(existing?'Tarefa atualizada.':'Tarefa adicionada.');
  });
  function createTaskFromText(title, options={}) {
    const clean=title.replace(/\s+(hoje|amanhã|amanha|depois de amanhã|depois de amanha)$/i,'').replace(/[.!?]+$/,'').trim();if(!clean)return null;
    const task={id:uid(),title:clean.charAt(0).toUpperCase()+clean.slice(1),description:'',due:options.due??today(),priority:options.priority||'medium',done:false,completedAt:null,createdAt:new Date().toISOString()};state.tasks.push(task);save();return task;
  }
  function toggleTask(id) {state.tasks=state.tasks.map(t=>t.id===id?{...t,done:!t.done,completedAt:!t.done?today():null}:t);save();}
  function removeTask(id) {state.tasks=state.tasks.filter(t=>t.id!==id);save();toast('Tarefa excluída.');}
  function toggleHabit(id) {state.habits=state.habits.map(h=>{if(h.id!==id)return h;const dates=new Set(h.completedDates||[]);dates.has(today())?dates.delete(today()):dates.add(today());return {...h,completedDates:[...dates].sort()};});save();}
  document.addEventListener('click',e=>{
    const action=e.target.closest('[data-action]');if(!action)return;const {action:act,id}=action.dataset;
    if(act==='toggle-task')toggleTask(id);
    if(act==='edit-task')openModal('task',id);
    if(act==='delete-task'){if(confirm('Excluir esta tarefa?'))removeTask(id);}
    if(act==='toggle-habit')toggleHabit(id);
    if(act==='edit-habit')openModal('habit',id);
    if(act==='delete-habit'){if(confirm('Excluir este hábito e seu histórico?')){state.habits=state.habits.filter(h=>h.id!==id);save();toast('Hábito excluído.');}}
    if(act==='edit-note')openModal('note',id);
    if(act==='delete-note'){if(confirm('Excluir esta anotação?')){state.notes=state.notes.filter(n=>n.id!==id);save();toast('Anotação excluída.');}}
    if(act==='new-task')openModal('task');if(act==='new-habit')openModal('habit');if(act==='new-note')openModal('note');
  });

  $('#topAddTask').addEventListener('click',()=>openModal('task'));
  $('#tasksAddButton').addEventListener('click',()=>openModal('task'));
  $('#calendarAddButton').addEventListener('click',()=>openModal('task'));
  $('#inlineAddTask').addEventListener('click',()=>openModal('task'));
  $('#habitsAddButton').addEventListener('click',()=>openModal('habit'));
  $('#inlineAddHabit').addEventListener('click',()=>openModal('habit'));
  $('#notesAddButton').addEventListener('click',()=>openModal('note'));
  $('#taskFilters').addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;taskFilter=b.dataset.filter;$$('.filter-tab').forEach(x=>x.classList.toggle('active',x===b));renderTasks();});
  $('#taskSort').addEventListener('change',e=>{taskSort=e.target.value;renderTasks();});
  $('#prevMonth').addEventListener('click',()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1);renderCalendar();});
  $('#nextMonth').addEventListener('click',()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1);renderCalendar();});
  $('#calendarGrid').addEventListener('click',e=>{const b=e.target.closest('[data-calendar-day]');if(b){selectedCalendarDay=b.dataset.calendarDay;renderCalendar();}});

  $('#heroChat').addEventListener('click',()=>setPage('assistant'));
  $('#openAssistant').addEventListener('click',()=>setPage('assistant'));
  $('#searchToggle').addEventListener('click',()=>{$('#searchBar').classList.toggle('hidden');if(!$('#searchBar').classList.contains('hidden'))$('#globalSearch').focus();});
  $('#globalSearch').addEventListener('input',()=>{renderTasks();renderNotes();});
  $('#globalSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){const q=e.target.value.trim().toLowerCase();const hasTask=state.tasks.some(t=>`${t.title} ${t.description||''}`.toLowerCase().includes(q));const hasHabit=state.habits.some(h=>`${h.title} ${h.description||''}`.toLowerCase().includes(q));setPage(hasTask?'tasks':hasHabit?'habits':'notes');}});

  function addMessage(role,content) {
    const welcome=$('.chat-welcome');if(welcome)welcome.remove();
    const el=document.createElement('div');el.className=`chat-message ${role}`;
    const avatar=role==='user'?'EU':icon('sparkles');
    el.innerHTML=`<div class="message-avatar">${avatar}</div><div class="chat-bubble"></div>`;
    $('.chat-bubble',el).textContent=content;
    $('#chatMessages').append(el);$('#chatMessages').scrollTop=$('#chatMessages').scrollHeight;
    state.messages.push({role,content,at:new Date().toISOString()});state.messages=state.messages.slice(-80);localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
  }
  function assistantLocalReply(text) {
    const lower=text.toLowerCase();const pending=state.tasks.filter(t=>!t.done);const dueToday=pending.filter(t=>t.due===today());
    if(/\b(resumo|resumir|pend[eê]ncias|minhas tarefas|o que tenho)\b/.test(lower)){
      if(!pending.length)return 'Sua lista está sem tarefas pendentes. Você pode aproveitar esse espaço para descansar, planejar ou escolher uma próxima ação.';
      const lines=pending.slice(0,6).map((t,i)=>`${i+1}. ${t.title}${t.due?` — ${t.due===today()?'hoje':formatDate(t.due)}`:''}${t.priority==='high'?' · prioridade alta':''}`).join('\n');
      return `Você tem ${pending.length} ${pending.length===1?'tarefa pendente':'tarefas pendentes'}. ${dueToday.length?`${dueToday.length} estão previstas para hoje.`:'Nenhuma está marcada para hoje.'}\n\n${lines}${pending.length>6?'\n… e outras tarefas.':''}\n\nUma boa forma de começar é escolher uma tarefa importante e definir apenas o primeiro passo.`;
    }
    if(/\b(planejar|planeje|organizar meu dia|organize meu dia|por onde come[cç]o)\b/.test(lower)){
      if(!pending.length)return 'Vamos começar pelo básico: escolha até três prioridades para hoje. Uma tarefa importante, uma necessária e uma pequena ação que deixe seu dia mais leve. Você pode registrá-las em “Tarefas”.';
      const picks=sortedTasks(pending).slice(0,3);return `Vamos simplificar. Sugiro começar por estas tarefas:\n\n${picks.map((t,i)=>`${i+1}. ${t.title}${t.priority==='high'?' (prioridade alta)':''}`).join('\n')}\n\nEscolha uma para fazer primeiro. Transforme-a em uma ação de 15 a 25 minutos e deixe espaço para pausas. Não precisamos preencher cada minuto do dia.`;
    }
    if(/\b(rotina|h[aá]bito|disciplina|const[aâ]ncia)\b/.test(lower)){
      return 'Para construir uma rotina sustentável, comece pequeno:\n\n1. Defina um horário de referência para acordar e dormir.\n2. Escolha duas prioridades importantes por dia.\n3. Separe blocos curtos para estudo, trabalho ou tarefas pessoais.\n4. Reserve pausas e tempo livre.\n5. Faça uma revisão de cinco minutos no fim do dia.\n\nNão tente mudar tudo de uma vez. Qual é a parte da sua rotina que mais está desorganizada?';
    }
    if(/\b(prioridade|priorizar|urgente)\b/.test(lower)){
      if(!pending.length)return 'Ainda não há tarefas na sua lista. Adicione o que está ocupando sua cabeça e podemos separar o que é urgente, importante e o que pode esperar.';
      const high=pending.filter(t=>t.priority==='high');return `Você tem ${pending.length} tarefas pendentes${high.length?` e ${high.length} marcada(s) como prioridade alta`:''}.\n\nUma forma prática de priorizar é considerar: prazo real, consequência de adiar e esforço necessário. Comece pela tarefa importante com prazo mais próximo, sem ignorar descanso e compromissos fixos.`;
    }
    return 'Posso ajudar a transformar essa ideia em um plano mais claro. Conte o que está acontecendo, o que precisa ser feito e, se houver, até quando. Também posso registrar tarefas: escreva “adicionar tarefa: estudar matemática amanhã”.\n\nNeste momento estou no modo local, então consigo organizar seus dados e responder a alguns pedidos diretamente. Ao conectar um modelo de IA, a conversa ficará mais flexível.';
  }
  function handleLocalCommand(text) {
    const lower=text.toLowerCase().trim();
    const original=text.trim();
    const match=original.match(/^(?:adicionar|adicione|criar|crie|anotar|anote|registrar|registre)\s+(?:uma\s+)?tarefa\s*[:\-]?\s*(.+)$/i);
    const reminder=original.match(/^(?:me\s+)?(?:lembre|lembrar)\s+(?:de\s+)?(.+)$/i);
    const need=original.match(/^(?:tenho que|preciso|não posso esquecer de|nao posso esquecer de)\s+(.+)$/i);
    const capture=match?.[1]||reminder?.[1]||need?.[1];
    if(capture){let due=today();if(/depois de amanhã|depois de amanha/i.test(capture))due=shiftDate(today(),2);else if(/amanhã|amanha/i.test(capture))due=shiftDate(today(),1);else if(/\bsem data\b/i.test(capture))due='';const priority=/urgente|muito importante|prioridade alta/i.test(capture)?'high':'medium';const task=createTaskFromText(capture,{due,priority});return task?`Pronto. Registrei “${task.title}”${task.due?` para ${task.due===today()?'hoje':formatDate(task.due)}`:''}. A tarefa já está na sua lista.`:'Não consegui identificar o nome da tarefa. Tente “adicionar tarefa: revisar minhas anotações”.';}
    const done=lower.match(/^(?:concluir|conclua|finalizar|finalize|marcar como feita)\s+(.+)$/i);
    if(done){const found=state.tasks.find(t=>!t.done&&t.title.toLowerCase().includes(done[1]));if(found){toggleTask(found.id);return `Marquei “${found.title}” como concluída.`;}return 'Não encontrei uma tarefa pendente com esse nome. Confira o título e tente novamente.';}
    return null;
  }
  function buildContext() {
    const tasks=state.tasks.filter(t=>!t.done).slice(0,30).map(t=>({title:t.title,due:t.due||null,priority:t.priority}));
    const habits=state.habits.map(h=>({title:h.title,doneToday:(h.completedDates||[]).includes(today())}));
    return {today:today(),tasks,habits};
  }
  async function sendChat(text) {
    const clean=text.trim();if(!clean||chatBusy)return;
    $('#chatSuggestions').classList.add('hidden');addMessage('user',clean);$('#chatInput').value='';$('#chatInput').style.height='auto';chatBusy=true;$('#sendButton').disabled=true;
    const typing=document.createElement('div');typing.className='chat-message';typing.id='typingBubble';typing.innerHTML=`<div class="message-avatar">${icon('sparkles')}</div><div class="chat-bubble"><span class="typing-dots"><i></i><i></i><i></i></span></div>`;$('#chatMessages').append(typing);$('#chatMessages').scrollTop=$('#chatMessages').scrollHeight;
    let answer;
    const command=handleLocalCommand(clean);
    if(command){answer=command;}
    else{
      try{
        const history=state.messages.filter(m=>m.role==='user'||m.role==='assistant').slice(-12).map(m=>({role:m.role,content:m.content}));
        const response=await fetch(new URL('api/chat',document.baseURI),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:clean,history:history.slice(0,-1),context:buildContext()})});
        if(!response.ok)throw new Error('Assistente externo indisponível');
        const data=await response.json();if(!data.reply)throw new Error('Resposta vazia');answer=data.reply;setAiStatus(true,data.model);
      }catch(error){answer=assistantLocalReply(clean);setAiStatus(false);}
    }
    $('#typingBubble')?.remove();addMessage('assistant',answer);chatBusy=false;$('#sendButton').disabled=false;$('#chatInput').focus();
  }
  $('#chatForm').addEventListener('submit',e=>{e.preventDefault();sendChat($('#chatInput').value);});
  $('#chatInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#chatForm').requestSubmit();}});
  $('#chatInput').addEventListener('input',e=>{e.target.style.height='auto';e.target.style.height=`${Math.min(e.target.scrollHeight,120)}px`;});
  $('#chatSuggestions').addEventListener('click',e=>{const b=e.target.closest('[data-prompt]');if(b)sendChat(b.dataset.prompt);});
  function setAiStatus(connected,model=''){
    aiConnected=connected;const stateEl=$('#connectionState'),mode=$('#aiModeLabel');
    stateEl.classList.toggle('connected',connected);stateEl.innerHTML=`<span class="state-dot"></span><span>${connected?'IA conectada':'Modo local'}</span>`;
    mode.classList.toggle('connected',connected);mode.innerHTML=`<span class="state-dot"></span> ${connected?`Modelo conectado${model?` · ${escapeHTML(model)}`:''}`:'Assistente local · sem conexão externa'}`;
  }
  async function checkAiStatus(){try{const res=await fetch(new URL('api/status',document.baseURI));if(!res.ok)throw new Error();const data=await res.json();setAiStatus(Boolean(data.connected),data.model);}catch{setAiStatus(false);}}
  $('#heroChat').addEventListener('click',()=>setPage('assistant'));

  // Backup tools: the person can keep a portable copy of their workspace.
  $('#profileButton').addEventListener('click',()=>{
    const menu=$('#profileMenu');menu.classList.toggle('hidden');$('#profileButton').setAttribute('aria-expanded',String(!menu.classList.contains('hidden')));
  });
  document.addEventListener('click',e=>{if(!e.target.closest('#profileButton')&&!e.target.closest('#profileMenu')){$('#profileMenu').classList.add('hidden');$('#profileButton').setAttribute('aria-expanded','false');}});
  $('#exportBackup').addEventListener('click',()=>{
    const payload={app:'Lumen',version:1,exportedAt:new Date().toISOString(),data:state};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`lumen-backup-${today()}.json`;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);$('#profileMenu').classList.add('hidden');toast('Backup exportado. Guarde o arquivo em um local seguro.');
  });
  $('#importBackupButton').addEventListener('click',()=>$('#importBackupFile').click());
  $('#importBackupFile').addEventListener('change',async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{const parsed=JSON.parse(await file.text());const incoming=parsed.data||parsed;if(!Array.isArray(incoming.tasks)||!Array.isArray(incoming.habits)||!Array.isArray(incoming.notes))throw new Error('Estrutura inválida');if(!confirm('Importar este backup e substituir os dados atuais deste navegador?'))return;state={...defaultState(),...incoming};save();toast('Backup importado com sucesso.');}
    catch{toast('Não foi possível importar. Confira se o arquivo é um backup válido do Lumen.');}
    finally{e.target.value='';$('#profileMenu').classList.add('hidden');}
  });
  $('#resetWorkspace').addEventListener('click',()=>{if(confirm('Isso apagará tarefas, hábitos, anotações e conversas deste navegador. Exportou um backup antes?')){state=defaultState();save();toast('Seu espaço foi limpo.');}$('#profileMenu').classList.add('hidden');});

  // Restore the most recent conversation locally.
  if(state.messages?.length){$('.chat-welcome')?.remove();state.messages.slice(-24).forEach(m=>{const el=document.createElement('div');el.className=`chat-message ${m.role}`;el.innerHTML=`<div class="message-avatar">${m.role==='user'?'EU':icon('sparkles')}</div><div class="chat-bubble"></div>`;$('.chat-bubble',el).textContent=m.content;$('#chatMessages').append(el);});$('#chatMessages').scrollTop=$('#chatMessages').scrollHeight;$('#chatSuggestions').classList.add('hidden');}
  if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register(new URL('sw.js',document.baseURI)).catch(()=>{});
  updateDateHeader();renderAll();checkAiStatus();
})();
