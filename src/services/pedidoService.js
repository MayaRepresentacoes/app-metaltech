import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';

const COLECAO = 'pedidos_metaltech';

export async function salvarPedido(pedido) {
  const docRef = await addDoc(collection(db, COLECAO), {
    ...pedido,
    criadoEm: serverTimestamp(),
  });
  return docRef.id;
}

export async function buscarPedidos() {
  const q = query(collection(db, COLECAO), orderBy('criadoEm', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ firebaseId: d.id, ...d.data() }));
}

export async function atualizarPedido(firebaseId, dados) {
  const ref = doc(db, COLECAO, firebaseId);
  await updateDoc(ref, { ...dados, atualizadoEm: serverTimestamp() });
}

export async function excluirPedidoFirebase(firebaseId) {
  await deleteDoc(doc(db, COLECAO, firebaseId));
}
