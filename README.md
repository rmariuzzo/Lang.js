![Lang.js – Laravel's Translator class in JavaScript](banner.png)

[![Tests](https://github.com/rmariuzzo/Lang.js/actions/workflows/tests.yml/badge.svg)](https://github.com/rmariuzzo/Lang.js/actions/workflows/tests.yml)
[![npm version](https://img.shields.io/npm/v/lang.js.svg)](https://www.npmjs.com/package/lang.js)
[![npm downloads](https://img.shields.io/npm/dm/lang.js.svg)](https://www.npmjs.com/package/lang.js)
[![License](https://img.shields.io/npm/l/lang.js.svg)](LICENSE)

Use your Laravel translations in JavaScript, with an API based on Laravel's [`Translator`](https://laravel.com/docs/localization). It has no dependencies and includes TypeScript types.

## Installation

```bash
npm install lang.js
```

## Usage

```js
import Lang from 'lang.js';

const lang = new Lang({
    messages: {
        'en.messages': {
            welcome: 'Welcome, :name!',
            apples: 'one apple|:count apples'
        },
        'es.messages': {
            welcome: '¡Bienvenido, :name!'
        }
    },
    locale: 'es',
    fallback: 'en'
});

lang.get('messages.welcome', { name: 'Ana' }); // "¡Bienvenido, Ana!"
lang.choice('messages.apples', 3); // "3 apples"
```

To generate the messages from your Laravel app, use [Laravel-JS-Localization](https://github.com/rmariuzzo/Laravel-JS-Localization):

```bash
php artisan lang:js --module resources/js/messages.js
```

### Options

| Option | Description |
|---|---|
| `messages` | The [messages](#messages) to use. |
| `locale` | The current locale. Defaults to the `lang` attribute of the page, or `en`. |
| `fallback` | The locale to use when a message is not found in the current one. |
| `returnArrays` | Set to `true` to [get arrays and objects](#arrays-and-objects). |
| `missingKeyHandler` | A function to call when a [message is not found](#missing-messages). |

<a name="messages-source-format"></a>

### Messages

Messages are grouped by locale and file name. Use dots for nested messages, and slashes for files in a subdirectory:

```js
const lang = new Lang({
    messages: {
        'en.messages': { home: { title: 'Home' } },
        'en.forum.thread': { reply: 'Reply' }
    }
});

lang.get('messages.home.title'); // "Home"
lang.get('forum/thread.reply'); // "Reply"
```

Use `addLines()` to add more messages later:

```js
lang.addLines({ 'messages.home.subtitle': 'Welcome' }, 'en');

lang.get('messages.home.subtitle'); // "Welcome"
```

### Replacements

Placeholders follow the case used in the message:

```js
const lang = new Lang({
    messages: { 'en.messages': { hello: 'Hello :name, :Name and :NAME' } }
});

lang.get('messages.hello', { name: 'ana' }); // "Hello ana, Ana and ANA"
```

Use a function to wrap the text of a tag, and `stringable()` to format objects:

```js
const lang = new Lang({
    messages: { 'en.messages': { terms: 'Read the <link>terms</link> before :date' } }
});

lang.stringable(Date, date => date.toISOString().slice(0, 10));

lang.get('messages.terms', {
    link: text => `<a href="/terms">${text}</a>`,
    date: new Date('2030-01-15')
}); // 'Read the <a href="/terms">terms</a> before 2030-01-15'
```

> **Note:** Replacements are not escaped. If you use the message as HTML, escape the values that come from your users.

### Plurals

Separate each form with `|`. You can also set the exact numbers or ranges:

```js
const lang = new Lang({
    messages: {
        'en.fruits': {
            apples: 'one apple|:count apples',
            pears: '{0} No pears|[1,19] Some pears|[20,*] Many pears'
        }
    }
});

lang.choice('fruits.apples', 1); // "one apple"
lang.choice('fruits.apples', 5); // "5 apples"
lang.choice('fruits.pears', 0); // "No pears"
lang.choice('fruits.pears', 20); // "Many pears"
```

You can also pass an array to count its items, or your own `count` to format the number:

```js
lang.choice('fruits.apples', ['Gala', 'Fuji']); // "2 apples"
lang.choice('fruits.apples', 1500, { count: '1,500' }); // "1,500 apples"
```

### Translation strings as keys

Use `__()` for messages from Laravel [JSON files](https://laravel.com/docs/localization#using-translation-strings-as-keys), such as `lang/es.json`. It also works with any other message:

```js
const lang = new Lang({
    messages: {
        'es.strings': { 'Hello :name': 'Hola :name' },
        'es.messages': { home: 'Inicio' }
    },
    locale: 'es'
});

lang.__('Hello :name', { name: 'Ana' }); // "Hola Ana"
lang.__('messages.home'); // "Inicio"
lang.__('Not translated'); // "Not translated"
```

If you load the JSON files yourself, add them under the locale and use any method:

```js
const lang = new Lang({
    messages: { es: { 'Log in': 'Entrar' } },
    locale: 'es'
});

lang.get('Log in'); // "Entrar"
```

### Arrays and objects

By default, only strings are returned. Enable `returnArrays` to also get arrays and objects:

```js
const lang = new Lang({
    messages: { 'en.faq': { questions: ['Who?', 'Why?'] } },
    returnArrays: true
});

lang.get('faq.questions'); // ["Who?", "Why?"]
```

Or use `array()`, which doesn't need the option and throws an error if the value is not an array or object. `string()` does the same for strings.

### Locales

Messages that are not found in the current locale are taken from the fallback one. To use more locales, or to change their order:

```js
lang.determineLocalesUsing(locales => ['es_MX', 'es', ...locales]);
```

To check or get a message without the fallback:

```js
lang.hasForLocale('messages.home', 'es');
lang.get('messages.home', {}, 'es', false);
```

### Missing messages

When a message is not found, its key is returned. Use a handler to report it, or to return a different text:

```js
const lang = new Lang({ messages: {} });

lang.handleMissingKeysUsing((key, replacements, locale, fallback) => {
    console.warn(`Missing ${locale} message: ${key}`);
    return `[${key}]`;
});

lang.get('messages.home'); // "[messages.home]"
```

## API

| Method | Description |
|---|---|
| `get(key, replacements?, locale?, fallback?)` | Get a message, or the key if not found. Set `fallback` to `false` to only use the given locale. |
| `string(key, replacements?, locale?, fallback?)` | Same as `get()`, but throws an error if the value is not a string. |
| `array(key, replacements?, locale?, fallback?)` | Get an array or object, or throw an error. |
| `trans(key, replacements?, locale?)` | Alias of `get()`. |
| `__(key, replacements?, locale?)` | Get a message, including the ones from JSON files. |
| `choice(key, count, replacements?, locale?)` | Get the plural form of a message for the given count. |
| `transChoice(key, count, replacements?, locale?)` | Alias of `choice()`. |
| `has(key, locale?, fallback?)` | Check if a message exists in the locale or in the fallback. |
| `hasForLocale(key, locale?)` | Check if a message exists in the locale only. |
| `getLocale()` / `setLocale(locale)` | Get or set the current locale. |
| `getFallback()` / `setFallback(locale)` | Get or set the fallback locale. |
| `determineLocalesUsing(callback)` | Set the function that chooses which locales are used, and their order. |
| `setMessages(messages)` | Replace all the messages. |
| `addLines(lines, locale, namespace?)` | Add messages to a locale. |
| `stringable(type, handler)` | Set how to format the objects of a class in replacements. |
| `handleMissingKeysUsing(handler)` | Set the function to call when a message is not found. |

## Contributing

Pull requests are welcome! Create a branch from `master` and add tests for your changes:

```bash
npm install
npm test
```

Use `npm run test:watch` to run the tests on every change. If you need help, [open an issue](https://github.com/rmariuzzo/Lang.js/issues).

## License

[MIT](LICENSE)
