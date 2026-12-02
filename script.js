const PRODUCT = {
  id: 'black-tee',
  name: 'The Black Tee',
  price: 32,
  image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=85'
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
    <article class="cart-line">
      <img src="${PRODUCT.image}" alt="">
      <div><h3>${PRODUCT.name}</h3><p>Black / Size ${item.size}</p>
        <div class="quantity-control"><button data-quantity="${index}" data-change="-1" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button data-quantity="${index}" data-change="1" aria-label="Increase quantity">+</button></div>
      </div>
      <div><strong>$${(PRODUCT.price * item.quantity).toFixed(2)}</strong><button class="remove-item" data-remove="${index}" aria-label="Remove item">×</button></div>
    </article>`).join('');
  const subtotal = cart.reduce((total, item) => total + PRODUCT.price * item.quantity, 0);
  document.querySelector('.subtotal strong').textContent = `$${subtotal.toFixed(2)}`;
  const remaining = Math.max(0, 75 - subtotal);
  document.querySelector('.shipping-note').innerHTML = remaining
    ? `You're <strong>$${remaining.toFixed(2)}</strong> away from free shipping.`
    : 'You’ve unlocked free shipping.';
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
  accountButton.textContent = 'ACCOUNT';
  accountButton.setAttribute('aria-label', 'Open account');
  header.insertBefore(accountButton, document.querySelector('.cart-trigger'));

  const dialog = document.createElement('dialog');
  dialog.className = 'account-dialog';
  dialog.setAttribute('aria-labelledby', 'account-title');
  dialog.innerHTML = `
    <button class="account-close" type="button" aria-label="Close account">×</button>
    <section class="account-signed-out">
      <p class="eyebrow">Your details, saved securely</p><h2 id="account-title">YOUR ACCOUNT</h2>
      <p class="account-intro">Sign in to save your contact and delivery details for next time.</p>
      <div class="account-tabs" role="group" aria-label="Choose sign in or create account">
        <button type="button" class="account-tab active" data-mode="signin">SIGN IN</button>
        <button type="button" class="account-tab" data-mode="signup">CREATE ACCOUNT</button>
      </div>
      <form class="auth-form">
        <label class="signup-name-field" hidden>Full name<input name="displayName" autocomplete="name" maxlength="100"></label>
        <label>Email address<input name="email" type="email" autocomplete="email" required maxlength="254"></label>
        <label>Password<input name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128"></label>
        <button class="account-submit" type="submit">SIGN IN</button>
      </form>
      <button class="google-signin" type="button">CONTINUE WITH GOOGLE</button>
      <p class="account-message" role="status" aria-live="polite"></p>
    </section>
    <section class="account-signed-in" hidden>
      <p class="eyebrow">Saved to your account</p><h2>YOUR DETAILS</h2>
      <p class="account-intro signed-in-as"></p>
      <form class="profile-form">
        <label>Full name<input name="fullName" autocomplete="name" required maxlength="100"></label>
        <label>Phone number<input name="phone" type="tel" autocomplete="tel" maxlength="30"></label>
        <label>Address line 1<input name="address1" autocomplete="address-line1" maxlength="150"></label>
        <label>Address line 2 <span class="optional">OPTIONAL</span><input name="address2" autocomplete="address-line2" maxlength="150"></label>
        <div class="address-row"><label>City<input name="city" autocomplete="address-level2" maxlength="100"></label><label>State / region<input name="region" autocomplete="address-level1" maxlength="100"></label></div>
        <div class="address-row"><label>Postal code<input name="postalCode" autocomplete="postal-code" maxlength="20"></label><label>Country<input name="country" autocomplete="country-name" maxlength="100"></label></div>
        <button class="account-submit" type="submit">SAVE MY DETAILS</button>
      </form>
      <p class="account-message profile-message" role="status" aria-live="polite"></p>
      <button class="signout-button" type="button">SIGN OUT</button>
    </section>`;
  document.body.append(dialog);

  accountButton.addEventListener('click', () => dialog.showModal());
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
  return dialog;
}

async function initFirebaseAccount(dialog) {
  const message = dialog.querySelector('.account-message');
  const profileMessage = dialog.querySelector('.profile-message');
  const signedOut = dialog.querySelector('.account-signed-out');
  const signedIn = dialog.querySelector('.account-signed-in');
  const accountButton = document.querySelector('.account-trigger');
  let firebase;

  try {
    const configModule = await import('./firebase-config.js');
    const config = configModule.default;
    if (!config || Object.values(config).some(value => !value || String(value).includes('YOUR_'))) {
      throw new Error('Firebase is not configured yet. Follow FIREBASE_SETUP.md to add your project settings.');
    }
    const [appSdk, authSdk, firestoreSdk] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js')
    ]);
    const app = appSdk.initializeApp(config);
    const auth = authSdk.getAuth(app);
    const db = firestoreSdk.getFirestore(app);
    firebase = { auth, db, authSdk, firestoreSdk };

    function setMessage(target, text, isError = false) {
      target.textContent = text;
      target.classList.toggle('is-error', isError);
    }
    function setBusy(form, busy) {
      form.querySelectorAll('button').forEach(button => button.disabled = busy);
    }

    dialog.querySelector('.auth-form').addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const email = String(data.get('email')).trim();
      const password = String(data.get('password'));
      const signup = dialog.querySelector('.account-tab.active').dataset.mode === 'signup';
      setBusy(form, true);
      setMessage(message, signup ? 'Creating your account…' : 'Signing you in…');
      try {
        if (signup) {
          const credential = await authSdk.createUserWithEmailAndPassword(auth, email, password);
          const fullName = String(data.get('displayName')).trim();
          if (fullName) await authSdk.updateProfile(credential.user, { displayName: fullName });
          await firestoreSdk.setDoc(firestoreSdk.doc(db, 'users', credential.user.uid), {
            fullName, phone: '', address1: '', address2: '', city: '', region: '', postalCode: '', country: '', updatedAt: firestoreSdk.serverTimestamp()
          }, { merge: true });
        } else {
          await authSdk.signInWithEmailAndPassword(auth, email, password);
        }
      } catch (error) {
        setMessage(message, friendlyAuthError(error), true);
      } finally {
        setBusy(form, false);
      }
    });

    dialog.querySelector('.google-signin').addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      setMessage(message, 'Opening Google sign-in…');
      try {
        await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider());
      } catch (error) {
        setMessage(message, friendlyAuthError(error), true);
      } finally {
        button.disabled = false;
      }
    });

    dialog.querySelector('.profile-form').addEventListener('submit', async event => {
      event.preventDefault();
      const user = auth.currentUser;
      if (!user) return;
      const form = event.currentTarget;
      const data = new FormData(form);
      const profile = Object.fromEntries(['fullName', 'phone', 'address1', 'address2', 'city', 'region', 'postalCode', 'country'].map(key => [key, String(data.get(key) || '').trim()]));
      setBusy(form, true);
      setMessage(profileMessage, 'Saving your details…');
      try {
        await firestoreSdk.setDoc(firestoreSdk.doc(db, 'users', user.uid), { ...profile, updatedAt: firestoreSdk.serverTimestamp() }, { merge: true });
        if (profile.fullName !== (user.displayName || '')) await authSdk.updateProfile(user, { displayName: profile.fullName });
        setMessage(profileMessage, 'Your details are saved to your account.');
      } catch (error) {
        setMessage(profileMessage, friendlyAuthError(error), true);
      } finally {
        setBusy(form, false);
      }
    });

    dialog.querySelector('.signout-button').addEventListener('click', async () => {
      try {
        await authSdk.signOut(auth);
        setMessage(message, 'You’re signed out.');
      } catch (error) {
        setMessage(profileMessage, friendlyAuthError(error), true);
      }
    });

    authSdk.onAuthStateChanged(auth, async user => {
      signedOut.hidden = Boolean(user);
      signedIn.hidden = !user;
      accountButton.textContent = user ? 'MY ACCOUNT' : 'ACCOUNT';
      if (!user) return;
      dialog.querySelector('.signed-in-as').textContent = user.email || 'Signed in';
      const form = dialog.querySelector('.profile-form');
      try {
        const snapshot = await firestoreSdk.getDoc(firestoreSdk.doc(db, 'users', user.uid));
        const profile = snapshot.exists() ? snapshot.data() : {};
        for (const field of form.elements) {
          if (field.name && Object.hasOwn(profile, field.name)) field.value = profile[field.name] || '';
        }
        if (!form.elements.fullName.value && user.displayName) form.elements.fullName.value = user.displayName;
        setMessage(profileMessage, '');
      } catch (error) {
        setMessage(profileMessage, friendlyAuthError(error), true);
      }
    });
  } catch (error) {
    const detail = error?.message || 'Check your Firebase settings and try again.';
    message.textContent = detail;
    message.classList.add('is-error');
    dialog.querySelectorAll('.auth-form button, .google-signin').forEach(button => button.disabled = true);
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
  return messages[error?.code] || 'Something went wrong. Please try again.';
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
const accountDialog = addAccountInterface();
initFirebaseAccount(accountDialog);
