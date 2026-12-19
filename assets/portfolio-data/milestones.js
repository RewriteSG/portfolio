const clamp = value => Math.max(0, Math.min(1, value));
function ease(value) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

export function milestoneFrame(progress, count) {
  const u = clamp((progress - .48) / .085);
  const position = clamp((u - .34) / .46) * count;
  const index = Math.max(0, Math.min(count - 1, Math.floor(position)));
  const edge = Math.min(position - index, index + 1 - position);
  return {u, index, zoom:ease(edge / .35), opacity:ease((edge - .13) / .18)};
}

export function parseMilestones(text, group) {
  // Preserve the original timeline in reading mode. Each dated branch is a stop.
  const entries = [];
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*(\d{4})\s*[─┬┼┴]+\s*(.*)$/);
    if (match) entries.push({year:match[1], heading:match[2], lines:[]});
    else {
      const detail = line.replace(/^[\s│]+/, '').trim();
      if (detail) {
        if (!entries.length) entries.push({year:'', heading:detail, lines:[]});
        else entries.at(-1).lines.push(detail);
      }
    }
  }
  return entries.map(({year, heading, lines}) => {
    if (group === 1 && /^(now|present|\d{4})$/i.test(heading) && lines.length) {
      const [title, ...details] = lines.join(' ').split(/\s+—\s+/);
      return {group, date:year + ' – ' + heading, title, detail:details.join(' — ')};
    }
    return {group, date:year, title:heading, detail:lines.join(' ')};
  });
}
