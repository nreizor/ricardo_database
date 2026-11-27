// ==========================================
// 1. РИКАРДО И АНИМАЦИЯ
// ==========================================
const ricardoBg  = document.getElementById('ricardoBg');
let danceTimer = null;

function startDance() {
  if (!ricardoBg) return;
  ricardoBg.classList.add('dancing');
  clearTimeout(danceTimer);
  danceTimer = setTimeout(() => {
    ricardoBg.classList.remove('dancing');
  }, 3000);
}

if (ricardoBg) {
  ricardoBg.addEventListener('click', startDance);
  ricardoBg.addEventListener('mouseenter', startDance);
}

// ==========================================
// 2. ВСПЛЫВАЮЩИЕ УВЕДОМЛЕНИЯ (TOAST)
// ==========================================
function showToast(message) {
  const toast = document.createElement('div');
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed; top: 24px; left: 50%; transform: translateX(-50%) translateY(-20px);
    background: rgba(30, 30, 30, 0.95); color: #fff; padding: 12px 20px; border-radius: 10px;
    border: 1px solid rgba(255,255,255,0.15); font-family: 'Inter', sans-serif; font-size: 14px;
    z-index: 100; opacity: 0; transition: opacity .3s ease, transform .3s ease;
    box-shadow: 0 10px 30px rgba(0,0,0,.5);
  `;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
  });

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(-20px)';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// ==========================================
// 3. ВХОД И РЕГИСТРАЦИЯ ПО EMAIL
// ==========================================
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const btnLogin = document.getElementById('btnLogin');
const btnRegister = document.getElementById('btnRegister');

function handleAuthError(error) {
  console.error(error);
  let msg = error.message;
  
  if (error.code === 'auth/email-already-in-use') msg = 'Эта почта уже зарегистрирована.';
  if (error.code === 'auth/invalid-email') msg = 'Некорректный адрес почты.';
  if (error.code === 'auth/weak-password') msg = 'Пароль слишком короткий (минимум 6 символов).';
  if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') msg = 'Неверная почта или пароль.';
  if (error.code === 'auth/operation-not-allowed') msg = 'Включите вход по Email/Password в консоли Firebase.';
  if (error.code === 'auth/api-key-not-valid') msg = 'Ошибка API-ключа. Проверьте firebaseConfig.';
  
  showToast(`Ошибка: ${msg}`);
}

if (btnLogin) {
  btnLogin.addEventListener('click', async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email || !password) return showToast('Заполните почту и пароль');

    try {
      const result = await window.firebaseSignInEmail(window.firebaseAuth, email, password);
      showToast(`Успешный вход: ${result.user.email}`);
      startDance();
    } catch (error) {
      handleAuthError(error);
    }
  });
}

if (btnRegister) {
  btnRegister.addEventListener('click', async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email || !password) return showToast('Заполните почту и пароль');

    try {
      const result = await window.firebaseCreateUser(window.firebaseAuth, email, password);
      
      // --- ДОБАВЛЕНО: Сохранение в базу данных (Firestore) ---
      // Мы используем метод fetch, чтобы не импортировать функции в обычный скрипт
      // Это простой запрос к REST API Firestore (только для демонстрации)
      const dbUrl = `https://firestore.googleapis.com/v1/projects/ricardo-baf80/databases/(default)/documents/users`;
      await fetch(dbUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            email: { stringValue: result.user.email },
            createdAt: { timestampValue: new Date().toISOString() }
          }
        })
      });
      // -----------------------------------------------------

      showToast(`Аккаунт создан: ${result.user.email}`);
      startDance();
    } catch (error) {
      handleAuthError(error);
    }
  });
}

// ==========================================
// 4. ВХОД ЧЕРЕЗ СОЦСЕТИ (Google, GitHub, Apple)
// ==========================================
const socialButtons = document.querySelectorAll('.social-buttons .btn');

socialButtons.forEach((btn) => {
  btn.addEventListener('click', async (e) => {
    e.preventDefault();
    const providerName = btn.dataset.provider;
    
    if (!providerName) return;

    console.log(`Попытка входа через ${providerName}`);
    
    let provider;
    if (providerName === "Google") {
      provider = new window.firebaseProviders.GoogleAuthProvider();
    } else if (providerName === "GitHub") {
      provider = new window.firebaseProviders.GithubAuthProvider();
    } else if (providerName === "Apple") {
      provider = new window.firebaseProviders.OAuthProvider('apple.com');
    }

    if (!provider) return;

    try {
      const result = await window.firebaseSignIn(window.firebaseAuth, provider);
      const user = result.user;
      showToast(`Привет, ${user.displayName || user.email}!`);
      startDance();
    } catch (error) {
      console.error("Ошибка входа:", error.message);
      let msg = error.message;
      if (error.code === 'auth/popup-blocked') msg = 'Браузер заблокировал окно. Разрешите всплывающие окна.';
      if (error.code === 'auth/operation-not-allowed') msg = `Включите ${providerName} в Firebase.`;
      if (error.code === 'auth/account-exists-with-different-credential') msg = 'Аккаунт с такой почтой уже существует другим способом.';
      
      showToast(`Ошибка: ${msg}`);
    }
  });
});