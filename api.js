import { useEffect, useState } from "react";
import {api} from "./engine.mjs"; export {api};
export function useData(path) {
  const [result, set] = useState({});
  useEffect(() => {
    let current = true;
    if (path)
      api(path)
        .then((data) => current && set({ path, data }))
        .catch(() => current && set({ path, error: true }));
    return () => {
      current = false;
    };
  }, [path]);
  return result.path === path ? result : {};
}
