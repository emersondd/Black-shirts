import configModule from './firebase-config.js';
const config = configModule;
const loading = document.querySelector('.profile-loading');
const signedOut = document.querySelector('.profile-signed-out');
const editor = document.querySelector('.profile-editor');
const form = document.querySelector('.profile-page-form');
const status = document.querySelector('.profile-status');
const signout = document.querySelector('.profile-signout');
const setStatus = (text, error = false) => { status.textContent = text; status.classList.toggle('is-error', error); };

async function start() {
  if (!config || Object.values(config).some(value => !value || String(value).includes('YOUR_'))) {
    loading.textContent = 'Firebase is not configured yet. Follow FIREBASE_SETUP.md to connect your project.';
    return;
  }
  try {
    const [appSdk, authSdk, firestoreSdk] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js')
    ]);
    const app = appSdk.initializeApp(config);
    const auth = authSdk.getAuth(app);
    const db = firestoreSdk.getFirestore(app);
    signout.addEventListener('click', async () => {
      try { await authSdk.signOut(auth); window.location.href = 'index.html'; }
      catch { setStatus('Could not sign out. Please try again.', true); }
    });
    authSdk.onAuthStateChanged(auth, async user => {
      loading.hidden = true;
      signedOut.hidden = Boolean(user);
      editor.hidden = !user;
      signout.hidden = !user;
      if (!user) return;
      document.querySelector('.profile-email').textContent = user.email || 'Signed in';
      try {
        const snapshot = await firestoreSdk.getDoc(firestoreSdk.doc(db, 'users', user.uid));
        const profile = snapshot.exists() ? snapshot.data() : {};
        for (const field of form.elements) if (field.name) field.value = profile[field.name] || '';
        if (!form.elements.fullName.value && user.displayName) form.elements.fullName.value = user.displayName;
      } catch { setStatus('Could not load your saved details. Check your connection and Firestore rules.', true); }
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const user = auth.currentUser;
      if (!user) return;
      const data = new FormData(form);
      const profile = Object.fromEntries(['fullName', 'phone', 'address1', 'address2', 'city', 'region', 'postalCode', 'country'].map(key => [key, String(data.get(key) || '').trim()]));
      const save = form.querySelector('.profile-save'); save.disabled = true; setStatus('Saving your details…');
      try {
        await firestoreSdk.setDoc(firestoreSdk.doc(db, 'users', user.uid), { ...profile, updatedAt: firestoreSdk.serverTimestamp() }, { merge: true });
        if (profile.fullName !== (user.displayName || '')) await authSdk.updateProfile(user, { displayName: profile.fullName });
        setStatus('Your details are saved to your account.');
      } catch { setStatus('Could not save your details. Check your connection and Firestore rules.', true); }
      finally { save.disabled = false; }
    });
  } catch {
    loading.textContent = 'Could not connect to Firebase. Check your configuration and try again.';
  }
}
start();
