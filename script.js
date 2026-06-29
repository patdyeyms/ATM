// ── STATE ─────────────────────────────────────────────
let currentPIN    = ['1','2','3','4'];
let balance       = 15500.00;
let pinAttempts   = 0;
const MAX_ATTEMPTS = 3;
let currentScreen = 'screen-pin';
let inputBuffer   = '';
let cpStep        = 0;
let cpNew         = '';
let txLog         = [];

// receipt pending state
let pendingReceipt = null; // { type, amount, newBalance, sign, label }

const screenTitles = {
  'screen-pin':       'BPI ATM — Enter PIN',
  'screen-menu':      'BPI ATM — Main Menu',
  'screen-balance':   'BPI ATM — Account Balance',
  'screen-deposit':   'BPI ATM — Cash Deposit',
  'screen-withdraw':  'BPI ATM — Cash Withdrawal',
  'screen-changepin': 'BPI ATM — Change PIN',
  'screen-receipt':   'BPI ATM — Receipt',
  'screen-another':   'BPI ATM — Transaction Complete',
  'screen-bye':       'BPI ATM — Thank You',
  'screen-locked':    'BPI ATM — Account Locked',
};

// ── CLOCK ─────────────────────────────────────────────
function updateClock() {
  document.getElementById('screen-time').textContent =
    new Date().toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
}
updateClock();
setInterval(updateClock, 1000);

function fmt(n) {
  return Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ── SCREEN ROUTER ─────────────────────────────────────
function goTo(id) {
  document.querySelectorAll('.screen-section').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.getElementById('screen-title').textContent = screenTitles[id] || 'BPI ATM';
  currentScreen = id;
  inputBuffer = '';

  if (id === 'screen-balance') {
    document.getElementById('bal-display').textContent = fmt(balance);
    document.getElementById('bal-time').textContent =
      new Date().toLocaleString('en-PH', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
    renderTxLog();
  }
  if (id === 'screen-deposit') {
    document.getElementById('dep-val').textContent = '';
    hide('dep-msg');
  }
  if (id === 'screen-withdraw') {
    document.getElementById('with-val').textContent = '';
    document.getElementById('with-bal-hint').textContent = fmt(balance);
    hide('with-msg');
  }
  if (id === 'screen-changepin') {
    cpStep = 0; cpNew = ''; inputBuffer = '';
    updateDots('cp', 0); updateCpSteps();
    document.getElementById('cp-step-label').textContent = 'Step 1 of 3 — Verify current PIN';
    hide('cp-msg');
  }
  if (id === 'screen-receipt') {
    renderReceipt();
  }
}

// ── RECEIPT ───────────────────────────────────────────
function showReceipt(type, amount, newBalance, sign, txLabel) {
  pendingReceipt = { type, amount, newBalance, sign, txLabel };
  goTo('screen-receipt');
}

function renderReceipt() {
  if (!pendingReceipt) return;
  const { type, amount, newBalance, sign, txLabel } = pendingReceipt;
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-PH', { year:'numeric', month:'long', day:'numeric' });
  const timeStr = now.toLocaleTimeString('en-PH', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
  const refNo = 'BPI' + now.getFullYear() + String(now.getMonth()+1).padStart(2,'0') +
                String(now.getDate()).padStart(2,'0') +
                String(Math.floor(Math.random()*100000)).padStart(6,'0');

  document.getElementById('rcpt-type').textContent    = txLabel;
  document.getElementById('rcpt-date').textContent    = dateStr;
  document.getElementById('rcpt-time').textContent    = timeStr;
  document.getElementById('rcpt-ref').textContent     = refNo;
  document.getElementById('rcpt-acct').textContent    = '••••  ••••  5892';
  document.getElementById('rcpt-amount').textContent  = (sign === '+' ? '+' : '-') + '₱' + fmt(amount);
  document.getElementById('rcpt-amount').className    = 'rcpt-amount ' + (sign === '+' ? 'plus' : 'minus');
  document.getElementById('rcpt-balance').textContent = '₱' + fmt(newBalance);
}

function receiptYes() {
  // "print" — show printing animation briefly then proceed
  const btn = document.getElementById('rcpt-yes-btn');
  btn.textContent = 'Printing…';
  btn.disabled = true;
  setTimeout(() => {
    btn.textContent = 'Print Receipt';
    btn.disabled = false;
    const { type, amount, newBalance, sign, txLabel } = pendingReceipt;
    pendingReceipt = null;
    showAnother('success', `₱${fmt(amount)} ${type.toLowerCase()}. Receipt printed.\nNew balance: ₱${fmt(newBalance)}`);
  }, 1200);
}

function receiptNo() {
  const { type, amount, newBalance, sign } = pendingReceipt;
  pendingReceipt = null;
  showAnother('success', `₱${fmt(amount)} ${type.toLowerCase()}. No receipt printed.\nNew balance: ₱${fmt(newBalance)}`);
}

// ── ANOTHER TRANSACTION ───────────────────────────────
function showAnother(type, message) {
  const labels = { success:'Success', error:'Error', info:'Done', warn:'Notice' };
  const paths  = {
    success: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    error:   'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    info:    'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
    warn:    'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
  };
  document.getElementById('another-banner').className = `result-banner ${type}`;
  document.getElementById('another-label').textContent = labels[type] || 'Done';
  document.getElementById('another-svg').innerHTML = `<path d="${paths[type] || paths.info}"/>`;
  document.getElementById('another-result').textContent = message;
  goTo('screen-another');
}

// ── FUNCTION BUTTONS (side) ───────────────────────────
function fnClick(side, idx) {
  if (currentScreen === 'screen-menu' && side === 'left') {
    const targets = ['screen-balance','screen-deposit','screen-withdraw','screen-changepin'];
    if (targets[idx]) goTo(targets[idx]);
  }
  if (currentScreen === 'screen-menu' && side === 'right' && idx === 0) doExit();
}

// ── KEY INPUT ─────────────────────────────────────────
function pressKey(k) {
  const limits = { 'screen-pin':4, 'screen-deposit':9, 'screen-withdraw':9, 'screen-changepin':4 };
  const lim = limits[currentScreen];
  if (lim && inputBuffer.length < lim) { inputBuffer += k; refreshDisplay(); }
}
function pressBack() {
  if (inputBuffer.length > 0) { inputBuffer = inputBuffer.slice(0,-1); refreshDisplay(); }
}
function pressClear() { inputBuffer = ''; refreshDisplay(); }
function pressCancel() {
  const blocked = ['screen-pin','screen-locked','screen-bye','screen-another','screen-receipt'];
  if (!blocked.includes(currentScreen)) { inputBuffer = ''; goTo('screen-menu'); }
}
function quickAmt(n) {
  if (currentScreen === 'screen-withdraw') {
    inputBuffer = String(n);
    document.getElementById('with-val').textContent = inputBuffer;
  }
}
function refreshDisplay() {
  switch (currentScreen) {
    case 'screen-pin':       updateDots('d', inputBuffer.length); break;
    case 'screen-deposit':   document.getElementById('dep-val').textContent  = inputBuffer; break;
    case 'screen-withdraw':  document.getElementById('with-val').textContent = inputBuffer; break;
    case 'screen-changepin': updateDots('cp', inputBuffer.length); break;
  }
}

// ── ENTER ─────────────────────────────────────────────
function pressEnter() {
  const map = {
    'screen-pin':       handlePIN,
    'screen-deposit':   handleDeposit,
    'screen-withdraw':  handleWithdraw,
    'screen-changepin': handleChangePin,
    'screen-balance':   () => showAnother('info','Balance retrieved successfully.'),
    'screen-another':   () => goTo('screen-menu'),
    'screen-bye':       resetATM,
    'screen-receipt':   receiptYes,
  };
  if (map[currentScreen]) map[currentScreen]();
}

// ── PIN ───────────────────────────────────────────────
function handlePIN() {
  if (inputBuffer.length < 4) {
    showMsg('pin-msg','pin-msg-text','warn','Please enter your complete 4-digit PIN.');
    return;
  }
  const correct = inputBuffer.split('').every((d,i) => d === currentPIN[i]);
  if (correct) {
    pinAttempts = 0; inputBuffer = '';
    updateDots('d',0); hide('pin-msg'); goTo('screen-menu');
  } else {
    pinAttempts++;
    document.getElementById(`pip${pinAttempts-1}`).className = 'attempt-pip used';
    inputBuffer = ''; updateDots('d',0);
    if (pinAttempts >= MAX_ATTEMPTS) { goTo('screen-locked'); }
    else {
      const left = MAX_ATTEMPTS - pinAttempts;
      showMsg('pin-msg','pin-msg-text','error',`Incorrect PIN. ${left} attempt${left>1?'s':''} remaining.`);
    }
  }
}

// ── DEPOSIT ───────────────────────────────────────────
function handleDeposit() {
  const raw = inputBuffer.trim();
  if (raw===''||isNaN(raw)) { showMsg('dep-msg','dep-msg-text','error','Please enter a valid numeric amount.'); return; }
  const amount = parseFloat(raw);
  if (amount<=0) { showMsg('dep-msg','dep-msg-text','error','Deposit amount must be greater than ₱0.00.'); return; }
  balance += amount;
  logTx('Cash Deposit', amount, '+');
  showReceipt('Deposited', amount, balance, '+', 'Cash Deposit');
}

// ── WITHDRAW ──────────────────────────────────────────
function handleWithdraw() {
  const raw = inputBuffer.trim();
  if (raw===''||isNaN(raw)) { showMsg('with-msg','with-msg-text','error','Please enter a valid numeric amount.'); return; }
  const amount = parseFloat(raw);
  if (amount<=0) { showMsg('with-msg','with-msg-text','error','Withdrawal amount must be greater than ₱0.00.'); return; }
  if (amount>20000) { showMsg('with-msg','with-msg-text','error','Withdrawal amount must be less than ₱20,000.00. Please go to the teller if you need to withdraw more.'); return; }
  if (amount%100!==0) { showMsg('with-msg','with-msg-text','warn','Amount must be a multiple of ₱100.'); return; }
  if (amount>balance) { showMsg('with-msg','with-msg-text','error',`Insufficient funds. Available: ₱${fmt(balance)}.`); return; }
  balance -= amount;
  logTx('Cash Withdrawal', amount, '-');
  showReceipt('Withdrawn', amount, balance, '-', 'Cash Withdrawal');
}

// ── CHANGE PIN ────────────────────────────────────────
function handleChangePin() {
  if (inputBuffer.length < 4) { showMsg('cp-msg','cp-msg-text','warn','PIN must be exactly 4 digits.'); return; }
  if (cpStep === 0) {
    const correct = inputBuffer.split('').every((d,i) => d===currentPIN[i]);
    if (!correct) { showMsg('cp-msg','cp-msg-text','error','Incorrect current PIN. Please try again.'); inputBuffer=''; updateDots('cp',0); return; }
    cpStep=1; inputBuffer=''; updateDots('cp',0); updateCpSteps();
    document.getElementById('cp-step-label').textContent='Step 2 of 3 — Enter your new PIN';
    showMsg('cp-msg','cp-msg-text','info','Current PIN verified. Enter your new PIN.');
  } else if (cpStep === 1) {
    cpNew=inputBuffer; cpStep=2; inputBuffer=''; updateDots('cp',0); updateCpSteps();
    document.getElementById('cp-step-label').textContent='Step 3 of 3 — Confirm your new PIN';
    showMsg('cp-msg','cp-msg-text','info','Re-enter your new PIN to confirm.');
  } else {
    if (inputBuffer!==cpNew) {
      showMsg('cp-msg','cp-msg-text','error','PINs do not match. Re-enter your new PIN.');
      cpStep=1; cpNew=''; inputBuffer=''; updateDots('cp',0); updateCpSteps();
      document.getElementById('cp-step-label').textContent='Step 2 of 3 — Enter your new PIN';
      return;
    }
    currentPIN=inputBuffer.split(''); cpStep=0; cpNew=''; inputBuffer='';
    showAnother('success','PIN changed successfully. Use your new PIN on next login.');
  }
}

// ── EXIT ──────────────────────────────────────────────
function doExit() { goTo('screen-bye'); setTimeout(resetATM, 3500); }

function resetATM() {
  pinAttempts=0; inputBuffer=''; cpStep=0; cpNew=''; pendingReceipt=null;
  for(let i=0;i<3;i++) document.getElementById(`pip${i}`).className='attempt-pip ok';
  updateDots('d',0); hide('pin-msg'); goTo('screen-pin');
}

// ── HELPERS ───────────────────────────────────────────
function updateDots(prefix, count) {
  for(let i=0;i<4;i++){
    const el=document.getElementById(`${prefix}${i}`);
    if(el) el.classList.toggle('filled', i<count);
  }
}
function updateCpSteps() {
  for(let i=0;i<3;i++){
    const el=document.getElementById(`cps${i}`);
    el.className='cp-dot'+(i<cpStep?' done':i===cpStep?' active':'');
  }
}
function showMsg(wrapperId, textId, type, text) {
  document.getElementById(wrapperId).className=`msg-box ${type}`;
  document.getElementById(textId).textContent=text;
}
function hide(id) {
  const el=document.getElementById(id);
  el.className='msg-box hidden';
  const span=el.querySelector('span');
  if(span) span.textContent='';
}
function logTx(type, amt, sign) {
  txLog.unshift({type,amt,sign,time:new Date().toLocaleTimeString('en-PH')});
  if(txLog.length>5) txLog.pop();
}
function renderTxLog() {
  const el=document.getElementById('tx-log');
  if(!txLog.length){ el.innerHTML='<div style="font-size:0.64rem;color:var(--gray-400);padding:8px 0;">No recent transactions this session.</div>'; return; }
  el.innerHTML=txLog.map(t=>`<div class="tx-log-item"><div><div class="tx-type">${t.type}</div><div class="tx-time">${t.time}</div></div><div class="tx-amt ${t.sign==='+'?'plus':'minus'}">${t.sign}₱${fmt(t.amt)}</div></div>`).join('');
}

// ── KEYBOARD ──────────────────────────────────────────
document.addEventListener('keydown', e => {
  if(e.key>='0'&&e.key<='9') pressKey(e.key);
  else if(e.key==='Enter')     pressEnter();
  else if(e.key==='Backspace'){ e.preventDefault(); pressBack(); }
  else if(e.key==='Escape')    pressCancel();
  else if(e.key==='Delete')    pressClear();
});