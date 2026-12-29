/* Private sign-in for srisankaran.com, using Firebase Authentication (email + password under the hood). */
import { firebaseConfig, usernameDomain } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
let ready = null;

export const configured = !!(firebaseConfig && firebaseConfig.apiKey);

async function load() {
  if (!configured) throw Object.assign(new Error('not-configured'), { code: 'not-configured' });
  if (!ready) ready = (async () => {
    const appM = await import(SDK + 'firebase-app.js');
    const authM = await import(SDK + 'firebase-auth.js');
    const app = appM.getApps().length ? appM.getApp() : appM.initializeApp(firebaseConfig);
    const auth = authM.getAuth(app);
    await authM.setPersistence(auth, authM.browserLocalPersistence);
    return { auth, m: authM };
  })();
  return ready;
}

const toEmail = u => { u = String(u || '').trim().toLowerCase(); return u.includes('@') ? u : u + '@' + usernameDomain; };

export async function signIn(username, password) {
  const { auth, m } = await load();
  const cred = await m.signInWithEmailAndPassword(auth, toEmail(username), password);
  return cred.user;
}

export async function signOut() {
  const { auth, m } = await load();
  await m.signOut(auth);
}

/* Resolves once with the signed-in user, or null. */
export async function currentUser() {
  if (!configured) return null;
  const { auth, m } = await load();
  if (auth.authStateReady) await auth.authStateReady();
  return auth.currentUser || await new Promise(res => { const off = m.onAuthStateChanged(auth, u => { off(); res(u); }); });
}

export function friendlyError(e) {
  const c = (e && e.code) || '';
  if (c === 'not-configured') return 'Sign-in is not set up yet.';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email|missing-password/.test(c)) return 'Incorrect username or password.';
  if (/too-many-requests/.test(c)) return 'Too many attempts. Please wait a few minutes.';
  if (/network|failed to fetch|unavailable/i.test(c + ' ' + (e && e.message))) return 'Could not reach the sign-in service. Check your connection.';
  if (/user-disabled/.test(c)) return 'This account is disabled.';
  return 'Sign-in failed. Please try again.';
}

/* The address of the box is stored in the signed-in account itself, so it never appears in the site's code. */
export const HOST = /^(?=.{4,120}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
export const cleanHost = v => String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/:?#].*$/, '');
export async function cloudHost() {
  const { auth, m } = await load();
  if (!auth.currentUser) return '';
  let h = cleanHost(auth.currentUser.displayName);
  if (!HOST.test(h)) { try { await m.reload(auth.currentUser); } catch (e) { /* offline */ } h = cleanHost(auth.currentUser.displayName); }
  if (!HOST.test(h)) return '';
  /* the box was renamed: an account that still holds the old name is moved to the new one, once */
  if (h.startsWith('sricloud.')) { h = 'nila.' + h.slice(9); m.updateProfile(auth.currentUser, { displayName: h }).catch(() => {}); }
  return h;
}
export async function saveCloudHost(v) {
  const { auth, m } = await load(), h = cleanHost(v);
  if (!HOST.test(h)) throw Object.assign(new Error('bad-host'), { code: 'bad-host' });
  await m.updateProfile(auth.currentUser, { displayName: h });
  return h;
}
