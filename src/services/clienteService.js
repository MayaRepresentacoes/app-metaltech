import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';

const COLECAO = 'clientes';

export async function salvarClienteFirebase(cliente) {
  const existente = await buscarClientePorCnpj(cliente.cnpj);
  if (existente) {
    await atualizarCliente(existente.firebaseId, cliente);
    return existente.firebaseId;
  }
  const docRef = await addDoc(collection(db, COLECAO), {
    ...cliente,
    criadoEm: serverTimestamp(),
  });
  return docRef.id;
}

export async function buscarClientes() {
  const q = query(collection(db, COLECAO), orderBy('nome', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ firebaseId: d.id, ...d.data() }));
}

export async function buscarClientePorCnpj(cnpj) {
  const q = query(collection(db, COLECAO), where('cnpj', '==', cnpj));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { firebaseId: d.id, ...d.data() };
}

export async function atualizarCliente(firebaseId, dados) {
  const ref = doc(db, COLECAO, firebaseId);
  await updateDoc(ref, { ...dados, atualizadoEm: serverTimestamp() });
}

export async function excluirCliente(firebaseId) {
  await deleteDoc(doc(db, COLECAO, firebaseId));
}
