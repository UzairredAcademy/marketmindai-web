'use client';

import { useEffect, useState } from 'react';

// Shows a timestamp in the visitor's own time zone. Rendered after mount so the server and browser agree.
export default function LocalTime({ iso }) {
  const [text, setText] = useState('');
  useEffect(() => {
    if (iso) {
      setText(
        new Date(iso).toLocaleString(undefined, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    }
  }, [iso]);
  return <span suppressHydrationWarning>{text}</span>;
}
