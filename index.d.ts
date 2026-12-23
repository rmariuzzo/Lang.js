declare module 'lang.js' {
    interface Messages {
        [key: string]: {
            [name: string]: any
        }
    }

    interface Replacements {
        [key: string]: string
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
        handleMissingKeysUsing(handler?: MissingKeyHandler): void;
        has(key: string, locale?: string): boolean;
        get<T = string>(key: string, replacements?: Replacements, locale?: string): T;
        trans<T = string>(key: string, replacements?: Replacements, locale?: string): T;
        __<T = string>(key: string, replacements?: Replacements, locale?: string): T;
        choice(key: string, number: number | readonly unknown[], replacements?: Replacements, locale?: string): string;
        transChoice(key: string, count: number | readonly unknown[], replacements?: Replacements, locale?: string): string;
    }
}