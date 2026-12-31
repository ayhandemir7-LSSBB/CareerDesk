/* The demo has no server. This file answers the screens instead of command() in app.py.
   Scores, PDFs and the replies of the assistant were prepared by make_answers.py. The rest happens in the
   memory of the browser: nothing is sent, nothing is saved. `read` opens a file of this repository. */
function demoServer(prepared, read) {
  const { today, link, search, chat, duplicates } = prepared;
  const copy = value => JSON.parse(JSON.stringify(value));
  const wait = time => new Promise(done => setTimeout(done, time));
  const fail = text => { throw new Refused(text); };
  class Refused extends Error {}

  // ---------- the board ----------
  let state = copy(prepared.state), ai = true;
  const saved = job => ['new', 'shortlisted'].includes(job.stage);
  const check = expected => expected === state.revision || fail('Your board changed. Reload before changing a record.');

  // A score belongs to the text of an ad. The demo cannot score a text that it does not know.
  // shortcut: a new rejection does not lower Win for the same employer, and changed facts change no score. The real app does both.
  const textOf = job => [job.title, job.location, job.description].map(text => (text || '').trim()).join('\n');
  const scores = new Map([
    ...search.listings.map(({ job, rating }) => [textOf(job), rating]), [textOf(link.job), link.scores],
    ...[...prepared.state.jobs, ...prepared.state.trash].map(job => [textOf(job), prepared.ratings[job.id]])]);
  const unknown = { match: null, fit: null, win: null, recorded: [], evidence: [], checks: ['The demo cannot score your own text. The real app can.'], basis: 'posting', provisional: false };
  const rating = job => scores.get(textOf(job)) || unknown;
  const board = () => ({ state, ratings: Object.fromEntries(state.jobs.map(job => [job.id, rating(job)])) });
  function change(next, expected) {
    check(expected);
    state = { ...next, revision: expected + 1 };
    return board();
  }
  function move(id, expected, from, into) {
    const record = state[from].find(job => job.id === id) || fail('Record unavailable. Reload your board.');
    return change({ ...state, [from]: state[from].filter(job => job !== record), ...into && { [into]: [record, ...state[into]] } }, expected);
  }

  // ---------- the job search ----------
  const norm = text => (text || '').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]+/g)?.join(' ') || '';
  const day = today.slice(0, 10), HIDES = ['Wrong location', 'German required'], GOOD = 'Excellent recommendation';
  const votes = new Map(), seen = new Set(), reports = {}, mail = { supported: true, active: true, connected: day, delivered: day, copyRequested: '', copySent: '' };
  let prefs = search.prefs, started = 0, running = null;

  function fits({ job, passes, junior }, filters) {
    const words = filters.keywords.split(',').map(norm).filter(Boolean), text = ` ${norm(job.title)} ${norm(job.company)} `;
    const one = key => !filters[key].length || filters[key].some(value => passes[key].includes(value));
    return one('focus') && one('titles') && one('places') && !(junior && filters.excludeJunior)
      && (!filters.companies.length || filters.companies.includes(job.company)) && (!words.length || words.some(word => text.includes(` ${word} `)));
  }
  function report(kind, filters) {
    const known = new Set([...state.jobs, ...state.trash].map(job => job.url)), found = search.listings.filter(item => fits(item, filters));
    const jobs = found.filter(({ job }) => !known.has(job.url)).map(({ job, source, passes }) => ({
      ...job, originSource: source, tags: (job.tags.some(tag => filters.focus.includes(tag)) ? job.tags : passes.focus)
        .filter(tag => filters.focus.includes(tag)),
      new: kind === 'daily' ? job.published === day : !seen.has(job.url), first: kind === 'daily' ? job.published : day }));
    const asked = name => !filters.companies.length || filters.companies.includes(name) || search.catalog.boards.includes(name);
    const sources = search.sources.filter(({ name }) => asked(name)).map(({ week, ...source }) => {
      const own = found.filter(item => item.source === source.name);
      return { ...source, ...kind === 'daily' && { week }, hits: own.length, incomplete: own.filter(({ job }) => job.snippet).length,
        unique: jobs.filter(job => job.originSource === source.name && job.new).length };
    });
    const result = { kind, at: day + (kind === 'daily' ? ' 08:00' : ' 09:00'), filters: copy(filters), baseline: kind === 'daily' || !!reports.manual, version: 4,
      checked: sources.reduce((sum, source) => sum + source.count, 0), duplicates: found.length - jobs.length, jobs, sources };
    if (kind === 'manual') jobs.forEach(job => seen.add(job.url));
    return result;
  }
  // Feedback moves similar roles by two points, at most eight. make_answers.py asked the real rules for every step.
  function decorate(result) {
    if (!result) return null;
    const jobs = result.jobs.map(job => {
      const similar = [...votes.values()].filter(vote => !HIDES.includes(vote.reason) && vote.tags.some(tag => job.tags.includes(tag)));
      const points = Math.max(-8, Math.min(8, 2 * similar.reduce((sum, vote) => sum + (vote.reason === GOOD ? 1 : -1), 0)));
      const [match, tier] = search.listings.find(item => item.job.url === job.url).points[points], feedback = votes.get(job.url)?.reason || '';
      return { ...job, feedback, preferencePoints: points, scores: { ...job.scores, match, feedback: points }, tier: feedback && feedback !== GOOD ? 'excluded' : tier };
    });
    const order = ({ scores, rank }) => [!scores.german, scores.fit, scores.win, scores.match, rank].map(Number);
    jobs.sort((a, b) => order(b).map((value, place) => value - order(a)[place]).find(Boolean) || 0);
    return { ...result, jobs };
  }
  // A search takes six seconds here. The real one asks every employer and takes longer.
  function progress() {
    const seconds = (Date.now() - started) / 1000, total = search.sources.length;
    if (running && seconds > 5.5) { reports.manual = report('manual', running.filters); running = null; }
    if (running) Object.assign(running, seconds > 4 ? { done: total, phase: 'details' } : { done: Math.min(total, Math.round(seconds / 4 * total)), phase: 'sources' }, { total });
  }
  function status(kind = 'manual', full = true) {
    progress();
    const info = { prefs, running: running && { ...running, filters: undefined }, error: '', hosted: true, last: day, dailyAvailable: true, manualAvailable: !!reports.manual, mail };
    return full ? { ...info, catalog: search.catalog, report: decorate(reports[kind] || reports.daily) } : info;
  }

  // ---------- files ----------
  let files;
  async function file(...question) {
    files ||= read('data/demo_files.json').then(found => found.json());
    return { bytes: (await files)[JSON.stringify(question)] || '' };
  }
  async function picture(path) {
    const bytes = new Uint8Array(await (await read('frontend/github/' + path)).arrayBuffer());
    return btoa(bytes.reduce((text, byte) => text + String.fromCharCode(byte), ''));
  }
  const pictures = async names => ({ images: Object.fromEntries(await Promise.all(names.map(async ([key, path]) => [key, await picture(path)]))) });
  const ALBUMS = ['spreekorb', 'fix', 'canyon', 'podcast', 'silver', 'desk', 'mapper', 'worth'];

  // ---------- one function for every action in app.py ----------
  const answers = {
    load: () => ({ ...board(), knowledge: null, ai, paused: '', limits: prepared.limits }),
    // The switch works. The demo has no model, so nothing is read and nothing costs money.
    ai_status: () => ({ state: ai ? 'on' : 'off', usd: 0, limit: 5, month: 'December', until: '1 January', read: 0, waiting: 0,
      paused: ai ? '' : 'AI is switched off. You can switch it on under Your data.' }),
    ai_switch({ on }) { ai = on; return answers.ai_status(); },
    readings: () => ({ readings: [] }),
    save: ({ state: next, expected }) => ({ revision: expected + 1, ratings: change(next, expected).ratings }),
    trash: ({ id, expected }) => move(id, expected, 'jobs', 'trash'),
    restore: ({ id, expected }) => move(id, expected, 'trash', 'jobs'),
    purge: ({ id, expected }) => move(id, expected, 'trash'),
    trash_saved({ ids, expected }) {
      const picked = state.jobs.filter(job => ids.includes(job.id) && saved(job));
      return change({ ...state, jobs: state.jobs.filter(job => !picked.includes(job)), trash: [...picked, ...state.trash] }, expected);
    },
    check_duplicates: () => ({ ...duplicates, checked: state.jobs.filter(saved).length }),
    preview_posting: ({ job }) => ({ scores: rating(job) }),
    fetch: ({ url }) => url === link.job.url ? link : fail('The demo has no internet and reads only the link of Alder Works: ' + link.job.url),
    read_posting: () => fail('The demo cannot read your own text. Type the employer and the job title, then choose Save & review. The CV and the letter still adapt to your text.'),

    search_status: ({ kind, full }) => status(kind, full),
    search_now({ filters }) {
      if (running) fail('A search is already running. Your results will appear here.');
      started = Date.now();
      running = { kind: 'manual', filters };
      return status('manual', false);
    },
    search_settings({ filters, enabled, time, emailEnabled }) {
      prefs = { filters, enabled, time, emailEnabled: emailEnabled ?? prefs.emailEnabled ?? true };
      return status('manual', false);
    },
    search_feedback({ kind, url, reason }) {
      const job = reports[kind].jobs.find(job => job.url === url);
      if (reason) votes.set(url, { reason, tags: job.tags }); else votes.delete(url);
      return status(kind);
    },
    copy_digest: () => ({ mail: Object.assign(mail, { copyRequested: day }) }),
    stop_mail: () => ({ mail: Object.assign(mail, { active: false, connected: '' }) }),
    connect_mail: () => fail('The demo sends no email.'),

    facts: () => ({ facts: prepared.facts }),
    save_facts: () => fail('The demo cannot calculate new scores. In the real app every score follows your facts.'),
    import_knowledge: () => fail("Private imports are available only in the signed-in workspace."),
    save_skills: () => fail('The demo has PDFs only for its own skill lines. In the real app every new draft uses yours.'),

    async chat({ posting, messages, letterOnly }) {
      const comment = letterOnly ? 'shorter' : messages.at(-1).text, role = state.jobs.find(job => job.id === chat.role);
      await wait(1400);
      if (!role || !posting.startsWith(`Company: ${role.company}\nTitle: ${role.title}\n`)) return chat.other;
      return chat.answers.find(([words]) => new RegExp(`\\b${words}\\b`, 'i').test(comment))?.[1] || chat.comment;
    },
    async report_paragraph({ note }) {
      await wait(1400);
      return note === prepared.report.note ? prepared.report : fail('The demo has no language model. It has a paragraph only for the note that Sam wrote. The real app writes one for every note.');
    },
    async pdf({ kind, rows }) {
      const found = await file(kind, rows);
      return found.bytes ? found : fail('The demo has a PDF only for the unchanged texts of the saved roles. The real app turns every text into a PDF.');
    },
    async application_log({ format, start, end, ids }) {
      const rows = ids.map(id => state.jobs.find(job => job.id === id)).sort((a, b) => a.date.localeCompare(b.date));
      const found = await file(format, start, end, rows.map(job => [job.date, job.company, job.title, job.stage]));
      return found.bytes ? found : fail('The demo has this report only for all applications that Sam started with. The real app writes it for every selection.');
    },
    portfolio_covers: () => pictures(ALBUMS.map(name => [name, name + '/cover.webp'])),
    portfolio_images: ({ album }) => pictures([1, 2, 3].map(number => [number, `${album}/${number}.webp`])),
    career_projects: () => fail('The demo has no private pictures.'),
    save_career_projects: () => fail('The demo does not read files.'),
  };
  reports.daily = report('daily', prefs.filters);

  return {
    async command({ action, ...fields }) {
      await wait(60); // a server also needs a moment
      try { return copy(await answers[action](copy(fields))); } catch (problem) {
        if (problem instanceof Refused) return { error: problem.message };
        throw problem;
      }
    },
  };
}
if (typeof module !== 'undefined') module.exports = demoServer;
