// HB-74 · Verifica que las pruebas E2E respeten el patrón Page Object Model.
// No abre el navegador ni llama a la API: revisa la estructura de tests/e2e, así que corre en CI
// (npm run test:e2e:config) y falla si alguien mezcla localizadores con casos de prueba.
//
// Reglas:
//   1. Cada archivo de pages/ exporta una clase con su mismo nombre que hereda de BasePage.
//   2. Un Page Object guarda el driver y define sus localizadores (By) en el constructor.
//   3. Los Page Objects no tienen aserciones: verificar es trabajo de los casos de prueba.
//   4. Los casos de prueba no importan Selenium ni construyen localizadores: usan los Page Objects.
//   5. Todo Page Object se usa en alguna suite (no quedan páginas huérfanas).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import test, { describe } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { By } from 'selenium-webdriver';
import { BasePage } from './pages/BasePage.js';

const e2eDir = path.dirname(fileURLToPath(import.meta.url));
const pagesDir = path.join(e2eDir, 'pages');

const pageFiles = readdirSync(pagesDir).filter((file) => file.endsWith('.js') && file !== 'BasePage.js');

// Casos de prueba: suites formales, UAT y el runner manual.
const suiteFiles = [
  ...readdirSync(e2eDir).filter((file) => file.endsWith('.e2e.test.js') || file === 'run.js'),
  ...readdirSync(path.join(e2eDir, 'uat')).filter((file) => file.endsWith('.test.js')).map((file) => path.join('uat', file)),
];

const read = (file) => readFileSync(path.join(e2eDir, file), 'utf8');
const importsOf = (source) => [...source.matchAll(/^import\s[^;]*?from\s+'([^']+)'/gm)].map((match) => match[1]);

// Un driver falso basta para construir un Page Object: los constructores solo definen localizadores.
const fakeDriver = Object.freeze({ fake: true });

async function loadPage(file) {
  const module = await import(pathToFileURL(path.join(pagesDir, file)).href);
  return module[path.basename(file, '.js')];
}

// Un localizador es un By o un grupo de By (por ejemplo, los campos de un formulario).
function isLocator(value) {
  if (value instanceof By) return true;
  return value !== null && typeof value === 'object' && Object.values(value).length > 0 && Object.values(value).every(isLocator);
}

test('hay Page Objects y suites que revisar', () => {
  assert.ok(pageFiles.length >= 10, `Se esperaban al menos 10 Page Objects y hay ${pageFiles.length}`);
  assert.ok(suiteFiles.length >= 5, `Se esperaban al menos 5 suites y hay ${suiteFiles.length}`);
});

describe('BasePage', () => {
  test('ofrece las acciones comunes que reutilizan todas las páginas', () => {
    for (const method of ['open', 'visible', 'text', 'click', 'type', 'setValue', 'feedbackNotice', 'definitions', 'waitFor']) {
      assert.equal(typeof BasePage.prototype[method], 'function', `BasePage.${method} no existe`);
    }
  });

  test('guarda el driver recibido', () => {
    assert.equal(new BasePage(fakeDriver).driver, fakeDriver);
  });
});

describe('Page Objects (pages/)', () => {
  for (const file of pageFiles) {
    describe(file, () => {
      test('exporta una clase con el nombre del archivo que hereda de BasePage', async () => {
        const PageClass = await loadPage(file);
        assert.equal(typeof PageClass, 'function', `${file} no exporta la clase ${path.basename(file, '.js')}`);
        assert.ok(PageClass.prototype instanceof BasePage, `${PageClass.name} no hereda de BasePage`);
      });

      test('guarda el driver y define sus localizadores con By', async () => {
        const PageClass = await loadPage(file);
        const page = new PageClass(fakeDriver);
        assert.equal(page.driver, fakeDriver, `${PageClass.name} no pasa el driver a BasePage`);

        const locators = Object.entries(page).filter(([name]) => name !== 'driver');
        assert.ok(locators.length > 0, `${PageClass.name} no define localizadores`);
        for (const [name, value] of locators) {
          assert.ok(isLocator(value), `${PageClass.name}.${name} no es un localizador By`);
        }
      });

      test('ofrece acciones propias de la página', async () => {
        const PageClass = await loadPage(file);
        const own = Object.getOwnPropertyNames(PageClass.prototype).filter((name) => name !== 'constructor');
        assert.ok(own.length > 0, `${PageClass.name} no tiene métodos propios`);
      });

      test('no contiene aserciones', () => {
        const source = read(path.join('pages', file));
        assert.doesNotMatch(source, /\bexpect\(/, `${file} usa expect(): las verificaciones van en los casos de prueba`);
        assert.ok(!importsOf(source).some((name) => name.includes('assert') || name.includes('jest')), `${file} importa una librería de aserciones`);
      });
    });
  }
});

describe('Casos de prueba (suites)', () => {
  for (const file of suiteFiles) {
    describe(file, () => {
      const source = read(file);
      const imports = importsOf(source);

      test('no importa Selenium ni construye localizadores', () => {
        assert.ok(!imports.some((name) => name.startsWith('selenium-webdriver')), `${file} importa selenium-webdriver directamente`);
        assert.doesNotMatch(source, /\bBy\.\w+\(/, `${file} construye un localizador By; debe ir en un Page Object`);
        assert.doesNotMatch(source, /\buntil\.\w+\(/, `${file} usa esperas de Selenium; deben ir en un Page Object`);
      });

      test('interactúa con la interfaz a través de Page Objects que existen', () => {
        const pageImports = imports.filter((name) => name.includes('/pages/'));
        assert.ok(pageImports.length > 0, `${file} no usa ningún Page Object`);
        for (const name of pageImports) {
          assert.ok(existsSync(path.join(e2eDir, path.dirname(file), name)), `${file} importa ${name}, que no existe`);
        }
      });
    });
  }
});

test('cada Page Object se usa en al menos una suite', () => {
  const used = new Set(suiteFiles.flatMap((file) => importsOf(read(file)))
    .filter((name) => name.includes('/pages/'))
    .map((name) => path.basename(name)));
  const unused = pageFiles.filter((file) => !used.has(file));
  assert.deepEqual(unused, [], `Page Objects sin uso: ${unused.join(', ')}`);
});
