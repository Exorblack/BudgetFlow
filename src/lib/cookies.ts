import Cookies from "js-cookie";

export function getCookie(name: string): string | undefined {
  return Cookies.get(name);
}

export function setCookie(name: string, value: string): void {
  Cookies.set(name, value, { path: "/" });
}

export function removeCookie(name: string): void {
  Cookies.remove(name, { path: "/" });
}

export function getToken(): string | undefined {
  return getCookie("token");
}

export function setToken(token: string): void {
  setCookie("token", token);
}

export function removeToken(): void {
  removeCookie("token");
}
