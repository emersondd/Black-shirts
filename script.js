const PRODUCT = {
  id: 'black-tee', name: 'The Black Tee', price: 32,
  image: 'https://images.unsplash.com/photo-1583743814966-8936f37f4678?auto=format&fit=crop&w=700&q=85'
};
const cart = [];
let selectedSize = null;
let toastTimer;
const status = document.querySelector('.selection-status');
const addButton = document.querySelector('.add-button');

function renderCart() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  document.querySelectorAll('.cart-count').forEach(element => element.textContent = count);
  const drawer = document.querySelector('.cart-drawer');
  drawer.classList.toggle('is-empty', count === 0);
  document.querySelector('.cart-items').innerHTML = cart.map((item, index) => `
    <article class="cart-line"><img src="${PRODUCT.image}" alt=""><div><h3>${PRODUCT.name}</h3><p>Black / Size ${item.size}</p>
      <div class="quantity-control"><button data-quantity="${index}" data-change="-1" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button data-quantity="${index}" data-change="1" aria-label="Increase quantity">+</button></div>
    </div><div><strong>$${(PRODUCT.price * item.quantity).toFixed(2)}</strong><button class="remove-item" data-remove="${index}" aria-label="Remove item">×</button></div></article>`).join('');
  const subtotal = cart.reduce((total, item) => total + PRODUCT.price * item.quantity, 0);
  document.querySelector('.subtotal strong').textContent = `$${subtotal.toFixed(2)}`;
  const remaining = Math.max(0, 75 - subtotal);
  document.querySelector('.shipping-note').innerHTML = remaining ? `You're <strong>$${remaining.toFixed(2)}</strong> away from free shipping.` : 'You’ve unlocked free shipping.';
}
function showToast(message) {
  const toast = document.querySelector('.toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}
function openCart() {
  const drawer = document.querySelector('.cart-drawer');
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  document.querySelector('.cart-backdrop').hidden = false;
  document.body.classList.add('cart-open');
  document.querySelector('.cart-close').focus();
}
function closeCart() {
  const drawer = document.querySelector('.cart-drawer');
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  document.querySelector('.cart-backdrop').hidden = true;
  document.body.classList.remove('cart-open');
}

function addAccountInterface() {
  const header = document.querySelector('.site-header');
  const accountButton = document.createElement('button');
  accountButton.className = 'account-trigger';
  accountButton.type = 'button';
  accountButton.textContent = 'LOG IN / SIGN UP';
  accountButton.setAttribute('aria-label', 'Log in or create an account');
  const headerSignout = document.createElement('button');
  headerSignout.className = 'header-signout';
  headerSignout.type = 'button';
  headerSignout.textContent = 'SIGN OUT';
  headerSignout.hidden = true;
  header.insertBefore(accountButton, document.querySelector('.cart-trigger'));
  header.insertBefore(headerSignout, document.querySelector('.cart-trigger'));

  const dialog = document.createElement('dialog');
  dialog.className = 'account-dialog';
  dialog.setAttribute('aria-labelledby', 'account-title');
  dialog.innerHTML = `
    <button class="account-close" type="button" aria-label="Close account">×</button>
    <section class="account-signed-out">
      <p class="eyebrow">Your details, saved securely</p><h2 id="account-title">YOUR ACCOUNT</h2>
      <p class="account-intro">Sign in to save your contact and delivery details for next time.</p>
      <div class="account-tabs" role="group" aria-label="Choose sign in or create account"><button type="button" class="account-tab active" data-mode="signin">SIGN IN</button><button type="button" class="account-tab" data-mode="signup">CREATE ACCOUNT</button></div>
      <form class="auth-form">
        <label class="signup-name-field" hidden>Full name<input name="displayName" autocomplete="name" maxlength="100"></label>
        <label>Email address<input name="email" type="email" autocomplete="email" required maxlength="254"></label>
        <label>Password<input name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128"></label>
        <button class="account-submit" type="submit">SIGN IN</button>
      </form>
      <button class="google-signin" type="button">CONTINUE WITH GOOGLE</button>
      <p class="account-message" role="status" aria-live="polite">If sign-in is unavailable, Firebase setup may be incomplete.</p>
    </section>
    <section class="account-signed-in" hidden><p class="eyebrow">Saved to your account</p><h2>YOUR PROFILE</h2><p class="account-intro signed-in-as"></p>
      <p class="account-intro">Edit your saved contact and delivery details from your profile page.</p><a class="profile-link" href="profile.html">GO TO MY PROFILE ↗</a>
      <button class="signout-button" type="button">SIGN OUT</button>
    </section>`;
  document.body.append(dialog);

  accountButton.addEventListener('click', () => {
    if (accountButton.dataset.authenticated === 'true') window.location.href = 'profile.html';
    else dialog.showModal();
  });
  dialog.querySelector('.account-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.querySelectorAll('.account-tab').forEach(tab => tab.addEventListener('click', () => {
    const signup = tab.dataset.mode === 'signup';
    dialog.querySelectorAll('.account-tab').forEach(item => item.classList.toggle('active', item === tab));
    dialog.querySelector('.signup-name-field').hidden = !signup;
    dialog.querySelector('.signup-name-field input').required = signup;
    dialog.querySelector('.auth-form [name="password"]').autocomplete = signup ? 'new-password' : 'current-password';
    dialog.querySelector('.account-submit').textContent = signup ? 'CREATE ACCOUNT' : 'SIGN IN';
    dialog.querySelector('.account-message').textContent = '';
  }));
  return { dialog, accountButton, headerSignout };
}

async function initFirebaseAccount(ui) {
  const { dialog, accountButton, headerSignout } = ui;
  const message = dialog.querySelector('.account-message');
  const authForm = dialog.querySelector('.auth-form');
  const googleButton = dialog.querySelector('.google-signin');
  let firebaseReady = false;
  const setMessage = (text, isError = false) => {
    message.textContent = text;
    message.classList.toggle('is-error', isError);
  };

  // Keep the controls responsive even when Firebase has not been configured or cannot load.
  // In that case, explain what is needed instead of letting the form silently reload the page.
  authForm.addEventListener('submit', event => {
    if (firebaseReady) return;
    event.preventDefault();
    setMessage('Sign-in is not connected yet. Add your Firebase web app settings in firebase-config.js, then serve this site over HTTP/HTTPS.', true);
  });
  googleButton.addEventListener('click', event => {
    if (firebaseReady) return;
    event.preventDefault();
    setMessage('Google sign-in is not connected yet. Configure Firebase Authentication and firebase-config.js first.', true);
  });

  try {
    const configModule = await import('./firebase-config.js');
    const config = configModule.default;
    if (!config || Object.values(config).some(value => !value || String(value).includes('YOUR_'))) {
      throw new Error('Firebase is not configured. Add your Firebase web app values to firebase-config.js; see FIREBASE_SETUP.md.');
    }
    const [appSdk, authSdk, firestoreSdk] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js')
    ]);
    const app = appSdk.initializeApp(config);
    const auth = authSdk.getAuth(app);
    const db = firestoreSdk.getFirestore(app);
    firebaseReady = true;

    authForm.addEventListener('submit', async event => {
      event.preventDefault();
      const formData = new FormData(authForm);
      const email = String(formData.get('email')).trim();
      const password = String(formData.get('password'));
      const signup = dialog.querySelector('.account-tab.active').dataset.mode === 'signup';
      authForm.querySelectorAll('button').forEach(button => button.disabled = true);
      setMessage(signup ? 'Creating your account…' : 'Signing you in…');
      try {
        if (signup) {
          const credential = await authSdk.createUserWithEmailAndPassword(auth, email, password);
          const fullName = String(formData.get('displayName')).trim();
          if (fullName) await authSdk.updateProfile(credential.user, { displayName: fullName });
          await firestoreSdk.setDoc(firestoreSdk.doc(db, 'users', credential.user.uid), {
            fullName, phone: '', address1: '', address2: '', city: '', region: '', postalCode: '', country: '', updatedAt: firestoreSdk.serverTimestamp()
          }, { merge: true });
        } else {
          await authSdk.signInWithEmailAndPassword(auth, email, password);
        }
      } catch (error) {
        setMessage(friendlyAuthError(error), true);
      } finally {
        authForm.querySelectorAll('button').forEach(button => button.disabled = false);
      }
    });

    googleButton.addEventListener('click', async () => {
      googleButton.disabled = true;
      setMessage('Opening Google sign-in…');
      try {
        await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider());
      } catch (error) {
        setMessage(friendlyAuthError(error), true);
      } finally {
        googleButton.disabled = false;
      }
    });

    const signOut = async () => {
      try { await authSdk.signOut(auth); setMessage('You’re signed out.'); }
      catch (error) { setMessage(friendlyAuthError(error), true); }
    };
    dialog.querySelector('.signout-button').addEventListener('click', signOut);
    headerSignout.addEventListener('click', signOut);

    authSdk.onAuthStateChanged(auth, async user => {
      dialog.querySelector('.account-signed-out').hidden = Boolean(user);
      dialog.querySelector('.account-signed-in').hidden = !user;
      accountButton.dataset.authenticated = String(Boolean(user));
      headerSignout.hidden = !user;
      if (!user) {
        accountButton.textContent = 'LOG IN / SIGN UP';
        accountButton.setAttribute('aria-label', 'Log in or create an account');
        return;
      }
      const fallbackName = user.displayName || (user.email ? user.email.split('@')[0] : 'CUSTOMER');
      const setGreeting = name => {
        accountButton.textContent = `WELCOME, ${name}`;
        accountButton.setAttribute('aria-label', `Welcome, ${name}. Open your profile.`);
      };
      setGreeting(fallbackName);
      dialog.querySelector('.signed-in-as').textContent = user.email || 'Signed in';
      try {
        const snapshot = await firestoreSdk.getDoc(firestoreSdk.doc(db, 'users', user.uid));
        const profile = snapshot.exists() ? snapshot.data() : {};
        setGreeting(profile.fullName || user.displayName || fallbackName);
      } catch (error) {
        setMessage(friendlyAuthError(error), true);
      }
    });
  } catch (error) {
    setMessage(error?.message || 'Could not connect to Firebase. Check FIREBASE_SETUP.md and try again.', true);
  }
}

function friendlyAuthError(error) {
  const messages = {
    'auth/email-already-in-use': 'There is already an account with this email. Try signing in.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/weak-password': 'Choose a password with at least 8 characters.',
    'auth/invalid-credential': 'That email and password combination did not work.',
    'auth/user-disabled': 'This account is disabled. Contact support.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed before finishing.',
    'auth/unauthorized-domain': 'Add this site’s domain to the authorized domains in Firebase Authentication.'
  };
  return messages[error?.code] || 'Something went wrong. Check your Firebase settings and try again.';
}

document.querySelector('.size-options').addEventListener('click', event => {
  const button = event.target.closest('[data-size]');
  if (!button) return;
  selectedSize = button.dataset.size;
  document.querySelectorAll('.size-button').forEach(sizeButton => {
    const selected = sizeButton === button;
    sizeButton.classList.toggle('selected', selected);
    sizeButton.setAttribute('aria-pressed', String(selected));
  });
  status.textContent = `Size ${selectedSize} selected`;
  addButton.disabled = false;
});
addButton.addEventListener('click', () => {
  if (!selectedSize) return;
  const existing = cart.find(item => item.size === selectedSize);
  if (existing) existing.quantity += 1;
  else cart.push({ size: selectedSize, quantity: 1 });
  renderCart();
  showToast(`The Black Tee / ${selectedSize} added to your bag`);
});
document.querySelector('.cart-trigger').addEventListener('click', openCart);
document.querySelector('.cart-close').addEventListener('click', closeCart);
document.querySelector('.cart-backdrop').addEventListener('click', closeCart);
document.querySelector('.cart-items').addEventListener('click', event => {
  if (event.target.matches('[data-remove]')) cart.splice(Number(event.target.dataset.remove), 1);
  if (event.target.matches('[data-quantity]')) {
    const index = Number(event.target.dataset.quantity);
    cart[index].quantity += Number(event.target.dataset.change);
    if (cart[index].quantity <= 0) cart.splice(index, 1);
  }
  renderCart();
});
document.querySelector('.checkout-button').addEventListener('click', () => {
  if (cart.length) showToast('Checkout is coming soon');
});
document.querySelector('.size-guide').addEventListener('click', () => document.querySelector('.size-dialog').showModal());
document.querySelector('.dialog-close').addEventListener('click', () => document.querySelector('.size-dialog').close());
document.querySelector('.size-dialog').addEventListener('click', event => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeCart(); });
renderCart();
initFirebaseAccount(addAccountInterface());
