import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyAh2KRJ_4HY3u-gcgWUlwY24SDvf4qwCIc',
  authDomain: 'maya-representaciones.firebaseapp.com',
  projectId: 'maya-representaciones',
  storageBucket: 'maya-representaciones.firebasestorage.app',
  messagingSenderId: '55896839055',
  appId: '1:55896839055:web:67c6b4929e0f466c7db1fa',
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export default app;
