type Cookie = { value: string; options?: object };

const cookies = new Map<string, Cookie>();

export const cookieJar = {
  get: (name: string) => cookies.get(name),
  set: (name: string, value: string, options?: object) => {
    cookies.set(name, { value, options });
  },
  delete: (name: string) => {
    cookies.delete(name);
  },
  clear: () => cookies.clear()
};
