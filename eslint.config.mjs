import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'public/**/*', 'api/index.js']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
