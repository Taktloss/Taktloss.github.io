(function () {
  const grid = document.getElementById('repoGrid');
  const status = document.getElementById('repoStatus');
  const search = document.getElementById('repoSearch');
  const count = document.getElementById('repoCount');
  if (!grid || !status || !search || !count) return;

  const excluded = new Set([
    'taktloss.github.io',
    'uetrans',
    'itf',
    'itf-collection',
    'itf-recomp-ui',
    'itf-psxrecomp',
    'steamkeytresor',
    'currencyconverter'
  ]);
  let projects = [];

  function makeCard(repo) {
    const card = document.createElement('article');
    card.className = 'repo-card';

    const title = document.createElement('h3');
    const link = document.createElement('a');
    link.href = repo.html_url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = repo.name;
    title.append(link);

    const description = document.createElement('p');
    description.textContent = repo.description || 'Keine Beschreibung hinterlegt.';

    const meta = document.createElement('div');
    meta.className = 'repo-meta';
    if (repo.language) {
      const language = document.createElement('span');
      language.textContent = repo.language;
      meta.append(language);
    }

    const updated = document.createElement('span');
    const date = new Date(repo.updated_at);
    updated.textContent = 'Aktualisiert ' + date.toLocaleDateString('de-DE');
    meta.append(updated);

    const more = document.createElement('span');
    more.className = 'repo-more';
    more.textContent = 'Auf GitHub ansehen →';

    card.append(title, description, meta, more);
    return card;
  }

  function render() {
    const query = search.value.trim().toLocaleLowerCase('de');
    const visible = projects.filter(function (repo) {
      return [repo.name, repo.description || '', repo.language || '']
        .join(' ')
        .toLocaleLowerCase('de')
        .includes(query);
    });

    grid.replaceChildren(...visible.map(makeCard));
    count.textContent = query ? visible.length + ' von ' + projects.length : projects.length + ' Projekte';
    status.textContent = visible.length ? '' : 'Keine Projekte für diese Suche gefunden.';
  }

  function nextPage(linkHeader) {
    const next = (linkHeader || '').split(',').find(function (part) {
      return part.includes('rel="next"');
    });
    const match = next && next.match(/<([^>]+)>/);
    return match ? match[1] : null;
  }

  async function loadProjects() {
    const repos = [];
    let url = 'https://api.github.com/users/Taktloss/repos?per_page=100&sort=updated';

    while (url) {
      const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
      if (!response.ok) throw new Error('GitHub API antwortet mit HTTP ' + response.status);
      const page = await response.json();
      if (!Array.isArray(page)) throw new Error('Unerwartete Antwort von der GitHub API');
      repos.push(...page);
      url = nextPage(response.headers.get('Link'));
    }

    projects = repos
      .filter(function (repo) {
        return repo.fork === false && !excluded.has(repo.name.toLowerCase());
      })
      .sort(function (a, b) {
        return new Date(b.updated_at) - new Date(a.updated_at);
      });

    status.textContent = projects.length ? '' : 'Es wurden keine öffentlichen Projekte gefunden.';
    render();
  }

  search.addEventListener('input', render);
  loadProjects().catch(function (error) {
    status.textContent = 'Die Projektliste konnte nicht geladen werden: ' + error.message;
    count.textContent = '';
  });
})();
