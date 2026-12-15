import React from 'react';

/**
 * Deterministic LIFO Modal Stack hook.
 * Ensures ESC closes only the topmost active modal layer cleanly without conflicting booleans.
 */
export function useModalStack<T extends string>() {
  const [stack, setStack] = React.useState<T[]>([]);

  const push = React.useCallback((id: T) => {
    setStack((prev) => [...prev.filter((item) => item !== id), id]);
  }, []);

  const replace = React.useCallback((id: T) => {
    setStack([id]);
  }, []);

  const pop = React.useCallback(() => {
    setStack((prev) => prev.slice(0, -1));
  }, []);

  const remove = React.useCallback((id: T) => {
    setStack((prev) => prev.filter((item) => item !== id));
  }, []);

  const clear = React.useCallback(() => {
    setStack([]);
  }, []);

  const toggle = React.useCallback((id: T) => {
    setStack((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const top: T | null = stack.length > 0 ? stack[stack.length - 1] : null;
  const isOpen = React.useCallback((id: T) => stack.includes(id), [stack]);

  return {
    stack,
    top,
    hasAny: stack.length > 0,
    isOpen,
    push,
    replace,
    pop,
    remove,
    clear,
    toggle,
  };
}
