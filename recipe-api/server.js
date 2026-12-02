// Kora Chef recipe API: a tiny web service with no dependencies.
const http = require('http');

const VERSION = 'v2';
const PORT = process.env.PORT || 8080;

const recipes = [
  { id: 1, name: 'Jollof rice', tags: ['rice', 'spicy', 'party'], minutes: 60 },
  { id: 2, name: 'Egusi soup', tags: ['soup', 'melon seed', 'spinach'], minutes: 75 },
  { id: 3, name: 'Suya chicken skewers', tags: ['chicken', 'spicy', 'grill'], minutes: 30 },
  { id: 4, name: 'Plantain and bean stew', tags: ['vegetarian', 'beans', 'plantain'], minutes: 45 },
  { id: 5, name: 'Pepper soup', tags: ['soup', 'spicy', 'goat'], minutes: 50 },
];

const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body, null, 2));
};

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  console.log(new Date().toISOString(), req.method, url.pathname);
  if (url.pathname === '/') return send(res, 200, { app: 'Kora Chef recipe API', version: VERSION, try: ['/recipes', '/recipes?q=spicy', '/health'] });
  if (url.pathname === '/health') return send(res, 200, { status: 'ok', version: VERSION });
  if (url.pathname === '/recipes') {
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const found = recipes.filter(r => !q || r.name.toLowerCase().includes(q) || r.tags.some(t => t.includes(q)));
    return send(res, 200, { version: VERSION, count: found.length, recipes: found });
  }
  const match = url.pathname.match(/^\/recipes\/(\d+)$/);
  if (match) {
    const recipe = recipes.find(r => r.id === Number(match[1]));
    return recipe ? send(res, 200, recipe) : send(res, 404, { error: 'No recipe with that id' });
  }
  send(res, 404, { error: 'Not found', try: ['/recipes', '/health'] });
}).listen(PORT, () => console.log(`Kora Chef ${VERSION} listening on port ${PORT}`));
