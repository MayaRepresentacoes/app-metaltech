import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'favoritos_produtos';

export async function getFavoritos() {
  try {
    const salvo = await AsyncStorage.getItem(KEY);
    return salvo ? JSON.parse(salvo) : [];
  } catch {
    return [];
  }
}

export async function toggleFavorito(produtoId) {
  try {
    const favs = await getFavoritos();
    const existe = favs.includes(produtoId);
    const novos = existe
      ? favs.filter((id) => id !== produtoId)
      : [...favs, produtoId];
    await AsyncStorage.setItem(KEY, JSON.stringify(novos));
    return !existe;
  } catch {
    return false;
  }
}

export async function isFavorito(produtoId) {
  const favs = await getFavoritos();
  return favs.includes(produtoId);
}
