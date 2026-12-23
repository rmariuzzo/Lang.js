declare module 'lang.js' {
    interface Messages {
        [key: string]: {
            [name: string]: any
        }
    }

    interface Replacements {
        [key: string]: string
    }

    type ReplacementValue = string | number | boolean | object | null | undefined | ((text: string) => string);

    /** Functions are applied to the text inside a tag with the same name, e.g. `<link>text</link>`. */
    interface ReplacementValues {
        [key: string]: ReplacementValue
    }

    export type MissingKeyHandler = (
        key: string,
        replacements: Replacements,
        locale: string,
        fallback?: string
    ) => string | void;

    export interface LangOptions {
        locale?: string;
        fallback?: string;
        messages?: any;
        missingKeyHandler?: MissingKeyHandler;
        /** Return arrays and objects from `get()`, instead of the key. */
        returnArrays?: boolean;
    }

    export default class Lang {
        constructor(options: LangOptions);
        setMessages(messages: Messages): void;
        getLocale(): string;
        setLocale(locale: string): void;
        getFallback(): string;
        setFallback(fallback: string): void;
        handleMissingKeysUsing(handler?: MissingKeyHandler): this;
        determineLocalesUsing(callback?: (locales: string[]) => string[]): void;
        stringable<T>(type: new (...args: any[]) => T, handler: (value: T) => string): void;
        /** Add messages by key, e.g. `{ 'messages.home': 'Home' }`. */
        addLines(lines: { [key: string]: any }, locale: string, namespace?: string): void;
        has(key: string, locale?: string, fallback?: boolean): boolean;
        hasForLocale(key: string, locale?: string): boolean;
        get<T = string>(key: string, replacements?: ReplacementValues, locale?: string, fallback?: boolean): T;
        /** Throws if the value is not a string. */
        string(key: string, replacements?: ReplacementValues, locale?: string, fallback?: boolean): string;
        /** Throws if the value is not an array or object. */
        array<T = any[]>(key: string, replacements?: ReplacementValues, locale?: string, fallback?: boolean): T;
        trans<T = string>(key: string, replacements?: ReplacementValues, locale?: string): T;
        __<T = string>(key: string, replacements?: ReplacementValues, locale?: string): T;
        choice(key: string, number: number | readonly unknown[], replacements?: ReplacementValues, locale?: string): string;
        transChoice(key: string, count: number | readonly unknown[], replacements?: ReplacementValues, locale?: string): string;
    }
}