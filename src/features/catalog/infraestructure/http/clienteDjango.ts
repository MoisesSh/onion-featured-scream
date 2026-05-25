const BASE_URL = process.env.NEXT_PUBLIC_DJANGO_API_URL || 'https://api.django.com';

async function request<T>(ruta: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${ruta}`);
  if (!res.ok) throw new Error(`Error HTTP: ${res.status}`);
  return res.json();
}

export const clienteDjango = {
  get: <T>(ruta: string) => request<T>(ruta),
};
