import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'public/**/*', 'api/**/*.js']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
