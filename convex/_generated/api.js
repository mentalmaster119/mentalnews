/* eslint-disable */

function createProxy(path = []) {
  return new Proxy(() => {}, {
    get(target, prop) {
      if (prop === "toString" || prop === "Symbol.toStringTag") {
        return () => path.join(".");
      }
      return createProxy([...path, prop]);
    }
  });
}

export const api = createProxy();
export const internal = createProxy();
export const components = {};
