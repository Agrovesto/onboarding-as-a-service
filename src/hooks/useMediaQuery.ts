import { useEffect, useState } from 'react';

type QueryProps = string;

/**
 * Subscribes to a CSS media query and returns whether it currently matches.
 * Initializes synchronously from `window.matchMedia` so layout decisions are
 * correct on the first render after refresh.
 */
export const useMediaQuery = (query: QueryProps): boolean => {
  const [match, setMatch] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const media = window.matchMedia(query);

    const listener = (): void => {
      setMatch(media.matches);
    };

    listener();
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query]);

  return match;
};
