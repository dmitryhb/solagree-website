import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import withNuxt from './.nuxt/eslint.config.mjs'

const restrictedImport = /^(?:(?:~~|@@)\/app\/|(?:~|@)\/|(?:\.\.?\/)+(?:app\/)?|\/app\/)(?:composables|services)(?!.*\/\.\.(?:\/|$))(?:\/|$)/
const boundaryMessage = 'Data, types, and utilities must not depend on composables or services.'

// Match the application exports in Nuxt's generated imports registry.
const autoImportSources = ['#imports', '#build/imports']
const nuxtImports = readFileSync(new URL('./.nuxt/imports.d.ts', import.meta.url), 'utf8')
const restrictedAutoImports = [...nuxtImports.matchAll(/^export (?:type )?\{ ([^}]+) \} from '\.\.\/app\/(?:composables|services)\/[^']+';/gm)]
  .flatMap(([, names]) => names.split(', ').map(name => name.split(' as ').at(-1)))

const normalizeImport = source => posix.normalize(source
  .replace(/^(?:~~|@@)\//, '/')
  .replace(/^(?:~|@)\//, '/app/'))

const importBoundary = {
  create(context) {
    const check = (node) => {
      const source = node.source?.type === 'TemplateLiteral' && node.source.expressions.length === 0
        ? node.source.quasis[0].value.cooked
        : node.source?.value
      if (typeof source !== 'string') return

      const checkedByCore = node.type !== 'ImportExpression' && node.type !== 'TSImportType'
      if (checkedByCore && restrictedImport.test(source)) return

      const isRegistry = !checkedByCore && autoImportSources.includes(source)
      if (isRegistry) {
        let qualifier = node.qualifier
        while (qualifier?.type === 'TSQualifiedName') qualifier = qualifier.left
        if (qualifier && !restrictedAutoImports.includes(qualifier.name)) return
      }

      if (isRegistry || restrictedImport.test(normalizeImport(source))) {
        context.report({ node: node.source, message: boundaryMessage })
      }
    }

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
      TSImportType: check
    }
  }
}

export default withNuxt({
  ignores: [
    '.nuxt/**',
    '.output/**',
    'dist/**',
    'node_modules/**'
  ],
  rules: {
    '@typescript-eslint/no-dynamic-delete': 'off',
    'no-control-regex': 'off',
    'vue/attributes-order': 'off',
    'vue/no-v-html': 'error',
    'vue/require-default-prop': 'off'
  }
}, {
  files: ['app/{data,types,utils}/**/*'],
  plugins: { solagree: { rules: { 'import-boundary': importBoundary } } },
  rules: {
    'no-restricted-imports': ['error', {
      paths: autoImportSources.map(name => ({ name, importNames: restrictedAutoImports, message: boundaryMessage })),
      patterns: [{ regex: restrictedImport.source, message: boundaryMessage }]
    }],
    'solagree/import-boundary': 'error'
  }
})
