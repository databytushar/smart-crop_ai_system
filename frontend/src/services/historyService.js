import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../firebase/config'
import { api } from './api'

/**
 * Unified user-scoped prediction history persistence.
 * Uses real Cloud Firestore when Firebase is configured,
 * otherwise stores per-user records in the FastAPI SQLite database.
 */
export async function saveHistoryRecord(user, record) {
  if (!user) return null

  const payload = {
    record_type: record.record_type,
    title: record.title,
    summary: record.summary,
    inputs: record.inputs || {},
    result: record.result || {},
    mode: record.mode || 'real_ml',
  }

  if (isFirebaseConfigured && user.auth_mode === 'firebase' && db) {
    const docRef = await addDoc(collection(db, 'prediction_history'), {
      ...payload,
      user_id: user.uid,
      created_at: new Date().toISOString(),
    })
    return {
      id: docRef.id,
      user_id: user.uid,
      ...payload,
      created_at: new Date().toISOString(),
    }
  }

  return api.createHistory(payload, user.token)
}

export async function fetchHistoryRecords(user, recordType = '') {
  if (!user) return []

  if (isFirebaseConfigured && user.auth_mode === 'firebase' && db) {
    const constraints = [where('user_id', '==', user.uid), orderBy('created_at', 'desc')]
    if (recordType) constraints.unshift(where('record_type', '==', recordType))
    const q = query(collection(db, 'prediction_history'), ...constraints)
    const snap = await getDocs(q)
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  }

  const res = await api.listHistory(recordType, user.token)
  return res.items || []
}

export async function deleteHistoryRecord(user, recordId) {
  if (!user) return false

  if (isFirebaseConfigured && user.auth_mode === 'firebase' && db) {
    await deleteDoc(doc(db, 'prediction_history', recordId))
    return true
  }

  await api.deleteHistory(recordId, user.token)
  return true
}

export async function clearAllHistoryRecords(user) {
  if (!user) return 0

  if (isFirebaseConfigured && user.auth_mode === 'firebase' && db) {
    const q = query(collection(db, 'prediction_history'), where('user_id', '==', user.uid))
    const snap = await getDocs(q)
    const batch = writeBatch(db)
    snap.docs.forEach((d) => batch.delete(d.ref))
    await batch.commit()
    return snap.size
  }

  const res = await api.clearHistory(user.token)
  return res.cleared || 0
}
