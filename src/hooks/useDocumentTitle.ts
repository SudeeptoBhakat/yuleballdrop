import { useEffect } from 'react';

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · YuleBallDrop` : 'YuleBallDrop — Secret Santa, Sorted.';
  }, [title]);
}
