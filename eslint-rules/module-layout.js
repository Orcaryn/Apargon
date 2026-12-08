import fs from 'node:fs';
import path from 'node:path';

const IMPORT = /(?:from|import\()\s*'(\.[^']*)'/g;

function isModule(dir) {
  return fs.existsSync(path.join(dir, 'index.ts'));
}

function inside(dir, parent) {
  return dir === parent || dir.startsWith(parent + path.sep);
}

function home(root, dir) {
  let parent = path.dirname(dir);

  while (parent !== root && !isModule(parent) && parent !== path.dirname(parent)) {
    parent = path.dirname(parent);
  }

  return parent;
}

function importedDirs(file) {
  return [...fs.readFileSync(file, 'utf8').matchAll(IMPORT)].map(([, spec]) => path.dirname(path.resolve(path.dirname(file), spec)));
}

function usersOf(root) {
  const users = new Map();

  for (const name of fs.readdirSync(root, { recursive: true })) {
    if (name.endsWith('.ts')) {
      const from = path.dirname(path.join(root, name));

      for (const to of importedDirs(path.join(root, name)).filter(dir => !inside(from, dir))) {
        users.set(to, (users.get(to) ?? new Set()).add(from));
      }
    }
  }

  return users;
}

function owner(root, dir, top) {
  let module = dir;

  while (module !== top && home(root, module) !== top) {
    module = home(root, module);
  }

  return module;
}

export default {
  meta: {
    docs: { description: 'Every module is a folder with an index.ts. A folder used by one module sits inside it; one used by two siblings sits in their parent.' },
    messages: {
      notIndex: 'Every module is a folder with an index.ts. Move this file to {{name}}/index.ts.',
      reachesIn: '{{to}} belongs to {{home}}. Import it there, or move it to a folder both modules sit in.',
      oneUser: 'Only {{user}} uses this module. Move it inside {{user}}.',
    },
    schema: [],
    type: 'problem',
  },
  create(context) {
    const root = path.join(context.cwd, 'src');
    const file = context.filename;
    const from = path.dirname(file);

    return {
      Program(node) {
        if (path.basename(file) !== 'index.ts') {
          context.report({ node, messageId: 'notIndex', data: { name: path.basename(file, '.ts') } });

          return;
        }

        for (const to of importedDirs(file).filter(dir => !inside(from, dir) && !inside(from, home(root, dir)))) {
          context.report({ node, messageId: 'reachesIn', data: { to: path.relative(root, to), home: path.relative(root, home(root, to)) || 'src' } });
        }

        if (from === root) {
          return;
        }

        const users = [...(usersOf(root).get(from) ?? [])];
        const top = home(root, from);

        if (users.length === 0 || !users.every(dir => inside(dir, top))) {
          return;
        }

        const owners = new Set(users.map(dir => owner(root, dir, top)));

        if (owners.size === 1 && !owners.has(top)) {
          context.report({ node, messageId: 'oneUser', data: { user: path.relative(root, [...owners][0]) } });
        }
      },
    };
  },
};
