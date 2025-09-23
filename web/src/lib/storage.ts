export const storage = {
    getNumber(key: string, fallback = 0) {
      if (typeof window === "undefined") return fallback;
      const raw = localStorage.getItem(key);
      const n = raw ? Number(raw) : NaN;
      return Number.isFinite(n) ? n : fallback;
    },
    setNumber(key: string, value: number) {
      if (typeof window === "undefined") return;
      localStorage.setItem(key, String(value));
    },
  };
  
  export const storageJSON = {
    get<T>(key: string, fallback: T): T {
      if (typeof window === "undefined") return fallback;
      try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
      } catch {
        return fallback;
      }
    },
    set<T>(key: string, value: T) {
      if (typeof window === "undefined") return;
      localStorage.setItem(key, JSON.stringify(value));
    },
  };

  export const todayKey = (base: string, d = new Date()) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${base}:${y}-${m}-${day}`;
  };
  
  