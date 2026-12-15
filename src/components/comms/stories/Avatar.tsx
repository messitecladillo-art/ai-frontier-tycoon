import { memo } from 'react';

// Front-facing portraits on a 24 × 24 grid. The silhouettes also work at watch size.
const cast: Record<string, [string, string, string, string, number]> = {
  me: ['#f7d484', '#342d49', '#fff0c9', '#2b827f', 1],
  mom: ['#fad7ca', '#683f48', '#ffdab7', '#c14c56', 2],
  xia: ['#f9deb0', '#873942', '#ffddba', '#e97149', 3],
  yu: ['#cbe4df', '#2a3852', '#edb08a', '#27657b', 4],
  su: ['#d0d9f5', '#422e4e', '#ffddbd', '#685790', 5],
  zhou: ['#cedfc5', '#4b4450', '#e7af86', '#3b7863', 6],
  gu: ['#f5ceb4', '#43333b', '#f2bf8c', '#9f4e44', 7],
  nian: ['#d6cbed', '#61457d', '#ffddbf', '#5065a0', 8],
  mo: ['#c3e6ed', '#2e364a', '#ffcb9b', '#3d8096', 9],
  yao: ['#ffdcdb', '#693a40', '#f4bd99', '#b5466a', 10],
};

export const Avatar = memo(function Avatar({ id, size = 40 }: { id: string; size?: number }) {
  const person = Object.hasOwn(cast, id);
  const [paper, hair, skin, cloth, type] = person ? cast[id] : cast.me;
  const groupTints = [
    ['#fbe1b2', '#92512f'],
    ['#e8d5f4', '#6f4c8f'],
    ['#c6e5dd', '#326d71'],
    ['#d2def7', '#4b5588'],
    ['#f9d4d8', '#a33f51'],
  ];
  const [back, front] =
    groupTints[Array.from(String(id)).reduce((sum, c) => sum + c.charCodeAt(0), 0) % groupTints.length];
  const glasses = type === 4 || type === 6 || type === 10;
  const long = [2, 3, 5, 8, 10].includes(type);
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      style={{ flex: 'none', display: 'block', borderRadius: Math.max(5, size * 0.26), overflow: 'hidden' }}
    >
      {!person ? (
        <>
          <path fill={back} d="M0 0h24v24H0z" />
          <path fill={front} d="M4 5h16v12h-8l-4 4v-4H4z" />
          <path fill="#fff7e5" d="M7 8h10v2H7zm0 4h7v2H7z" />
        </>
      ) : (
        <>
          <path fill={paper} d="M0 0h24v24H0z" />
          <path fill="#fff" opacity=".52" d="M2 5h1V4h1v1h1v1H4v1H3V6H2zm18 6h2v2h-2z" />
          {type === 2 && <path fill={hair} d="M12 1h5v1h2v5h-7z" />}
          <path fill={hair} d="M7 4h2V3h6v1h2v1h2v3h1v6h-2v3H6v-3H4V8h1V5h2z" />
          {long && <path fill={hair} d="M5 10h14v4h1v4h1v3H3v-3h1v-4h1z" />}
          <path fill={cloth} d="M3 24v-3h2v-2h3v-1h8v1h3v2h2v3z" />
          <path fill="#fff3d9" d="M8 18h8v2h-2v2h-4v-2H8z" />
          <path fill={skin} d="M6 9h12v3h1v3h-2v2h-2v1h-2v2h-2v-2H9v-1H7v-2H5v-3h1z" />
          <path
            fill={hair}
            d={long ? 'M5 8h14v5h-2v-2h-2V9h-2V8h-1v2H9v1H7v2H5z' : 'M5 7h14v5h-2v-2h-3V9h-3v2H9v-1H7v2H5z'}
          />
          <path fill="#fff2c9" opacity=".27" d="M7 6h3v1H7zm4-1h2v1h-2z" />
          {type === 3 && <path fill="#ffcc47" d="M5 8h4v1H5zm0 2h3v1H5z" />}
          {type === 7 && <path fill="#543c42" d="M9 16h6v2H9z" />}
          {type === 8 && (
            <path fill="#f1bb70" d="M3 9h1V7h1V5h2V4h10v1h2v2h1v2h1v5h-3V9h1V7h-2V6H7v1H5v2h1v5H3z" />
          )}
          {type === 9 && <path fill="#3e8395" d="M4 8h1V5h2V4h2V3h6v1h2v1h2v3h2v1H4z" />}
          {type === 1 && <path fill="#ef855a" d="M5 7h14v1H5z" />}
          <path fill="#33283a" d="M8 12h2v2H8zm6 0h2v2h-2z" />
          {glasses && (
            <path fill="none" stroke={hair} strokeWidth="1" d="M6.5 11.5h5v3h-5zm6 0h5v3h-5zm-1 1h1" />
          )}
          <path fill="#dc806f" d="M7 15h2v1H7zm8 0h2v1h-2z" />
          <path fill={type === 7 ? '#fff' : '#9b4f4c'} d="M11 16h2v1h-2z" />
          <path fill="#fff" opacity=".35" d="M5 21h2v3H5zm12 0h1v3h-1z" />
        </>
      )}
    </svg>
  );
});
