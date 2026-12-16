const paths={
  laugh:'<circle cx="12" cy="12" r="9"/><path d="M6 10q2-4 4 0m4 0q2-4 4 0M7 14q5 8 10 0z"/>',
  wink:'<circle cx="12" cy="12" r="9"/><path d="M6 10q2-4 4 0m5-1h1m-8 5q4 6 8 0"/>',
  wonder:'<circle cx="12" cy="12" r="9"/><path d="M7 9h1m8 0h1"/><circle cx="12" cy="15" r="2.5"/>',
  hand:'<path d="m5 14-2-6q0-2 2-1l3 5-2-8q1-2 2-1l3 8-1-9q1-1 2 0l2 9 1-7q2-1 2 1v9l3-3q3 0 1 3l-5 7Q7 24 5 14Z"/>',
  music:'<path d="M8 17V6l12-3v12M8 10l12-3"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>',
  bow:'<circle cx="10" cy="6" r="3"/><path d="m4 14 10-5 5 4-1 8m-4-11-2 8-5 1"/>',
  jump:'<circle cx="13" cy="4" r="2"/><path d="m3 6 8 3 9-5M11 9l2 5-7 6m6-6 6 2-1 5"/>',
  castle:'<path d="M3 21V8h5v4h8V8h5v13H3Zm6 0v-5q3-4 6 0v5M2 8l3-6 4 6m6 0 4-6 3 6M12 11V3l3 1-3 2"/>',
  home:'<path d="M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7"/>',
  focus:'<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  turn:'<path d="M11 7c5 0 10 2 10 5s-5 5-10 5-9-2-9-5q0-2 3-3M10 4 7 7l3 3"/>',
  minus:'<path d="M5 12h14" stroke-width="3"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  sound:'<path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3z"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute:'<path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3z"/><path d="m16 9 6 6m0-6-6 6"/>',
  parents:'<path d="M12 2c3 2 6 3 9 3 0 10-2 13-9 17C5 18 3 15 3 5q5 0 9-3Z" fill="currentColor"/><path d="m8 12 3 3 5-6" stroke="white"/>',
  down:'<path d="m6 10 6 6 6-6" stroke-width="3"/>',
  close:'<path d="m6 6 12 12M6 18 18 6" stroke-width="3"/>',
  check:'<path d="m4 13 5 5L20 6" stroke-width="3"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="5"/>',
  play:'<path fill="currentColor" d="M6 4q0-1 1 0l13 8L7 20q-1 1-1 0Z"/>',
  multiply:'<path d="M6 6l12 12M6 18 18 6" stroke-width="4.5"/>',
  cards:'<rect width="12" height="16" x="3" y="6" rx="2" transform="rotate(-14 9 14)" fill="currentColor"/><rect x="9" y="2" width="12" height="17" rx="2" transform="rotate(12 15 10)" fill="currentColor" stroke="var(--tone)"/><path d="M15 6l3 4-3 4-3-4Z" stroke="none" fill="var(--tone)"/>',
  planet:'<circle cx="12" cy="12" r="8" fill="currentColor"/><path d="M4 10c-12 12 28-2 15-4" stroke="var(--tone)" stroke-width="3"/><path d="M5 10c-15 12 29-2 14-3"/>',
  bolt:'<path fill="currentColor" d="m14 2-11 12h8l-1 8 11-13h-8z"/>',
  hint:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm1 4h4"/>',
  book:'<path d="M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 6v14"/>',
  cake:'<path d="M3 21h18v-9H3zM3 16q3-3 6 0t6 0 6 0M7 8V6m5 2V4m5 4V6"/>',
  movie:'<rect x="2" y="4" width="20" height="16" rx="3"/><path fill="currentColor" d="M10 9v6l5-3z"/>',
  tent:'<path d="M10 2l12 19H2L14 2M8 21l4-7 4 7"/>',
  plus:'<path d="M5 12h14M12 5v14" stroke-width="3"/>'
}
export function ico(name){
  if(name==='star')return '<svg class="ico star" viewBox="0 0 40 40" aria-hidden="true"><path fill="#ffad15" stroke="#ef8000" d="M17 5Q20 0 23 5L28 13 37 15Q41 16 38 21L31 28 32 36Q32 40 27 38L20 34 12 38Q7 40 8 35L9 27 2 20Q0 16 4 15L13 13Z"/><path fill="#ffe557" d="M18 5Q20 2 22 5L27 14 36 15Q39 16 36 19L29 25 30 34 20 29 10 34 11 25 4 19Q1 16 5 15L14 14Z"/><path fill="#fff9a0" d="M20 5V20L5 17 15 15Z"/><path fill="#ffbd00" d="M20 20L36 16 28 24 30 34Z"/></svg>'
  return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.3" aria-hidden="true">'+paths[name]+'</svg>'
}
export const pic=i=>'<img class="pic" src="art/icon-'+i+'.webp" alt="">'
