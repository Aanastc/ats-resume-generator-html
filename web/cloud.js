// =============================================================================
// Sincronização na nuvem (Firebase Auth + Firestore)
// Expõe window.cloud para o app.js (script clássico). Se o Firebase não carregar
// (offline, bloqueador), o app continua funcionando só com o armazenamento local.
//
// Estrutura no Firestore (tudo sob careerStudio/{uid}):
//   careerStudio/{uid}                    -> perfil (nome, e-mail, último acesso)
//   careerStudio/{uid}/data/resume        -> currículo base
//   careerStudio/{uid}/data/talent        -> status dos cadastros em sites de talentos
//   careerStudio/{uid}/jobs/{jobId}       -> acompanhamento de vagas (salva, candidatei, adaptei)
// =============================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  serverTimestamp,
  setDoc
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import { firebaseConfig, OWNER_EMAILS, ROOT_COLLECTION } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = "pt-BR"; // e-mails de verificação e recuperação de senha em português

// Mensagens de erro do Firebase Auth em português
const AUTH_ERRORS = {
  "auth/invalid-email": "E-mail inválido.",
  "auth/missing-password": "Informe a senha.",
  "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
  "auth/email-already-in-use": "Já existe uma conta com este e-mail. Use “Entrar”.",
  "auth/invalid-credential": "E-mail ou senha incorretos.",
  "auth/wrong-password": "E-mail ou senha incorretos.",
  "auth/user-not-found": "Não existe conta com este e-mail.",
  "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
  "auth/network-request-failed": "Sem conexão com a internet.",
  "auth/popup-blocked": "O navegador bloqueou a janela de login. Permita pop-ups para este site.",
  "auth/popup-closed-by-user": null, // a pessoa fechou a janela: não é erro
  "auth/cancelled-popup-request": null,
  "auth/unauthorized-domain": "Este endereço não está autorizado no Firebase (Authentication → Settings → Authorized domains).",
  "auth/operation-not-allowed": "Este método de login não está ativado no Firebase (Authentication → Sign-in method).",
  "auth/configuration-not-found": "O Firebase Authentication ainda não foi ativado no projeto jobs-3a608. Acesse o Console do Firebase → Authentication → Começar e ative Google e E-mail/Senha."
};

function friendly(err) {
  if (err?.code in AUTH_ERRORS) {
    const msg = AUTH_ERRORS[err.code];
    return msg === null ? null : Object.assign(new Error(msg), { code: err.code });
  }
  return err;
}

async function wrap(fn) {
  try {
    return await fn();
  } catch (err) {
    const e = friendly(err);
    if (e) throw e;
    return null; // cancelado pela pessoa
  }
}
// Cache local do Firestore: funciona offline e sincroniza quando a conexão volta.
const db = initializeFirestore(app, { localCache: persistentLocalCache() });

const listeners = new Set();
let currentUser = null;
let resolveReady;
const ready = new Promise((r) => (resolveReady = r));

const userRef = () => doc(db, ROOT_COLLECTION, currentUser.uid);
const dataRef = (name) => doc(db, ROOT_COLLECTION, currentUser.uid, "data", name);
const jobRef = (id) => doc(db, ROOT_COLLECTION, currentUser.uid, "jobs", safeId(id));
// Ponte compartilhada entre Career Studio (jobs-3a608) e StudyFlow (alstudy-60f4a)
// Por segurança, nunca embutimos chave padrão no código-fonte: a usuária define sua própria chave privada (>= 24 chars) no navegador.
const BRIDGE_KEY_STORAGE = "cs_studyflow_bridge_key_v1";
const LEGACY_LEAKED_KEY = "ana-career-studyflow-bridge-2027-v1";
const getBridgeKey = () => {
  try {
    const k = (localStorage.getItem(BRIDGE_KEY_STORAGE) || "").trim();
    if (!k || k === LEGACY_LEAKED_KEY || k.length < 24) return "";
    return k;
  } catch {
    return "";
  }
};
const setBridgeKey = (key) => {
  const cleanKey = String(key || "").trim();
  if (cleanKey === LEGACY_LEAKED_KEY) {
    throw new Error("Essa chave antiga foi revogada por segurança. Gere ou digite uma nova chave privada.");
  }
  if (cleanKey.length < 24) throw new Error("A chave privada da ponte precisa ter ao menos 24 caracteres.");
  localStorage.setItem(BRIDGE_KEY_STORAGE, cleanKey);
  return cleanKey;
};
const generateBridgeKey = () => {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
};
const bridgeRef = (key = getBridgeKey()) => (key && key.length >= 24 ? doc(db, "integrationBridge", key) : null);
// IDs de documento não podem conter "/" nem passar de 1500 bytes
const safeId = (id) => encodeURIComponent(String(id)).slice(0, 400);

// Firestore não aceita undefined: limpa o objeto antes de gravar
const clean = (value) => JSON.parse(JSON.stringify(value ?? null));

function requireUser() {
  if (!currentUser) throw new Error("Faça login para sincronizar.");
}

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  if (user) {
    // Registra o perfil (sem bloquear a interface se falhar)
    setDoc(userRef(), {
      name: user.displayName || "",
      email: user.email || "",
      last_seen_at: serverTimestamp()
    }, { merge: true }).catch((e) => console.warn("[cloud] perfil:", e.message));
  }
  resolveReady();
  listeners.forEach((fn) => fn(user));
});

window.cloud = {
  enabled: true,
  ready,
  get user() {
    if (!currentUser) return null;
    const email = (currentUser.email || "").toLowerCase();
    return {
      uid: currentUser.uid,
      name: currentUser.displayName || email.split("@")[0],
      email,
      photo: currentUser.photoURL,
      verified: currentUser.emailVerified,
      provider: currentUser.providerData[0]?.providerId || "password",
      isOwner: OWNER_EMAILS.includes(email)
    };
  },
  onAuthChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  signInWithGoogle: () =>
    wrap(async () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      return signInWithPopup(auth, provider);
    }),
  signInWithEmail: (email, password) => wrap(() => signInWithEmailAndPassword(auth, email.trim(), password)),
  signUp: (name, email, password) =>
    wrap(async () => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name?.trim()) await updateProfile(cred.user, { displayName: name.trim() });
      sendEmailVerification(cred.user).catch(() => {}); // confirmação de e-mail (não bloqueia o uso)
      listeners.forEach((fn) => fn(cred.user)); // atualiza o nome exibido
      return cred;
    }),
  resetPassword: (email) => wrap(() => sendPasswordResetEmail(auth, email.trim())),
  signOut: () => signOut(auth),

  // Documentos simples (currículo, cadastros)
  async load(name) {
    requireUser();
    const snap = await getDoc(dataRef(name));
    return snap.exists() ? snap.data() : null;
  },
  async save(name, payload) {
    requireUser();
    await setDoc(dataRef(name), { ...clean(payload), saved_at: serverTimestamp() });
  },
  watch(name, fn) {
    requireUser();
    return onSnapshot(dataRef(name), (snap) => fn(snap.exists() ? snap.data() : null, snap.metadata.hasPendingWrites));
  },

  // Acompanhamento de vagas
  async setJob(id, data) {
    requireUser();
    await setDoc(jobRef(id), { ...clean(data), job_id: String(id), updated_at: serverTimestamp() }, { merge: true });
  },
  async removeJob(id) {
    requireUser();
    await deleteDoc(jobRef(id));
  },
  watchJobs(fn) {
    requireUser();
    return onSnapshot(collection(db, ROOT_COLLECTION, currentUser.uid, "jobs"), (snap) => {
      const map = {};
      snap.forEach((d) => (map[d.data().job_id || decodeURIComponent(d.id)] = d.data()));
      fn(map);
    });
  },

  // Ponte em tempo real Career Studio <-> StudyFlow (funciona entre os dois projetos Firebase)
  getBridgeKey,
  setBridgeKey,
  generateBridgeKey,
  hasBridgeKey: () => Boolean(getBridgeKey()),
  async loadBridge() {
    const ref = bridgeRef();
    if (!ref) return null;
    const snap = await getDoc(ref);
    return snap.exists() ? snap.data() : null;
  },
  async saveBridge(patch) {
    const ref = bridgeRef();
    if (!ref) return false;
    await setDoc(
      ref,
      { ...clean(patch), schemaVersion: 2, bridge_updated_at: serverTimestamp() },
      { merge: true }
    );
    return true;
  },
  async emitBridgeEvent(event) {
    const current = (await this.loadBridge()) || {};
    const existing = Array.isArray(current.events) ? current.events : [];
    const eventId = event.eventId || `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    if (existing.some((e) => e.eventId === eventId)) return eventId;
    const entry = {
      eventId,
      type: event.type || "career_signal",
      sourceApp: "career_studio",
      status: event.status || "emitted",
      timestamp: event.timestamp || new Date().toISOString(),
      correlationId: event.correlationId || null,
      summary: String(event.summary || "").slice(0, 240)
    };
    const nextEvents = [entry, ...existing].slice(0, 50);
    await this.saveBridge({ events: nextEvents });
    return eventId;
  },
  async upsertLearningObjective(objective) {
    const current = (await this.loadBridge()) || {};
    const list = Array.isArray(current.learningObjectives) ? [...current.learningObjectives] : [];
    const now = new Date().toISOString();
    const id = objective.id || `obj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const idx = list.findIndex((o) => o.id === id);
    const nextObj = {
      id,
      title: objective.title,
      skillIds: Array.isArray(objective.skillIds) ? objective.skillIds : [],
      category: objective.category || "skill_gap",
      sourceType: objective.sourceType || "skill_gap",
      priority: objective.priority || "high",
      targetDate: objective.targetDate || null,
      relatedCompany: objective.relatedCompany || null,
      relatedRole: objective.relatedRole || null,
      relatedJobId: objective.relatedJobId || null,
      status: objective.status || "sent",
      notes: objective.notes || "",
      createdAt: idx >= 0 ? list[idx].createdAt : now,
      updatedAt: now
    };
    if (idx >= 0) list[idx] = nextObj;
    else list.unshift(nextObj);
    const trimmed = list.slice(0, 40);
    const existingEvents = Array.isArray(current.events) ? current.events : [];
    const eventEntry = {
      eventId: `evt-obj-${id}-${Date.now()}`,
      type: objective.sourceType === "post_interview_remediation"
        ? "post_interview_remediation_requested"
        : objective.sourceType === "interview_prep"
          ? "interview_prep_requested"
          : objective.sourceType === "portfolio_prereq"
            ? "portfolio_project_prerequisites_requested"
            : "skill_gap_identified",
      sourceApp: "career_studio",
      status: "emitted",
      timestamp: now,
      correlationId: id,
      summary: `Objetivo enviado ao StudyFlow: ${nextObj.title} (${nextObj.priority})`
    };
    await this.saveBridge({
      learningObjectives: trimmed,
      events: [eventEntry, ...existingEvents].slice(0, 50)
    });
    return nextObj;
  },
  async syncAppliedJobPriority({ jobId, title, company, url = "", appliedAt, reviewSkills = [], learnSkills = [] }) {
    if (!getBridgeKey()) return false;
    const current = (await this.loadBridge()) || {};
    const now = appliedAt || new Date().toISOString();
    const existingJobs = Array.isArray(current.appliedJobsPrep) ? current.appliedJobsPrep : [];
    const cleanReview = [...new Set((reviewSkills || []).map((s) => String(s).trim()).filter(Boolean))];
    const cleanLearn = [...new Set((learnSkills || []).map((s) => String(s).trim()).filter(Boolean))];
    const entry = {
      jobId: String(jobId),
      title: String(title || "Vaga"),
      company: String(company || ""),
      url: String(url || ""),
      appliedAt: now,
      reviewSkills: cleanReview,
      learnSkills: cleanLearn
    };
    const nextApplied = [entry, ...existingJobs.filter((j) => String(j.jobId) !== String(jobId))].slice(0, 25);

    const existingObjectives = Array.isArray(current.learningObjectives) ? [...current.learningObjectives] : [];
    const objId = `obj-app-${safeId(jobId).slice(0, 48)}`;
    const nextObj = {
      id: objId,
      title: `Vaga aplicada: ${entry.title}${entry.company ? ` @ ${entry.company}` : ""}`,
      skillIds: [...cleanLearn, ...cleanReview].map((s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_")),
      category: "job_application",
      sourceType: "job_application",
      priority: "critical",
      relatedCompany: entry.company || null,
      relatedRole: entry.title,
      relatedJobId: entry.jobId,
      status: "sent",
      notes: [
        cleanLearn.length ? `Aprender (faltam na vaga): ${cleanLearn.join(", ")}` : "",
        cleanReview.length ? `Revisar (já domina): ${cleanReview.join(", ")}` : ""
      ].filter(Boolean).join(" | "),
      createdAt: now,
      updatedAt: now
    };
    const idx = existingObjectives.findIndex((o) => o.id === objId);
    if (idx >= 0) existingObjectives[idx] = nextObj;
    else existingObjectives.unshift(nextObj);

    const existingEvents = Array.isArray(current.events) ? current.events : [];
    const ev = {
      eventId: `evt-apply-${objId}-${Date.now()}`,
      type: "job_application_study_priority_created",
      sourceApp: "career_studio",
      status: "emitted",
      timestamp: now,
      correlationId: objId,
      summary: `Inscrição em ${entry.title} (${entry.company}) → ${cleanReview.length} revisão + ${cleanLearn.length} novos temas no StudyFlow`
    };

    return this.saveBridge({
      appliedJobsPrep: nextApplied,
      learningObjectives: existingObjectives.slice(0, 40),
      events: [ev, ...existingEvents].slice(0, 50)
    });
  },
  watchBridge(fn) {
    const ref = bridgeRef();
    if (!ref) return () => {};
    return onSnapshot(
      ref,
      (snap) => fn(snap.exists() ? snap.data() : null),
      (err) => console.warn("[cloud] bridge watch:", err.message)
    );
  }
};

window.dispatchEvent(new Event("cloud-ready"));
