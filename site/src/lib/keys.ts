// the name a main-menu key carries through a page change, so the browser can move it from its old place to its new one
export const keyName = (href: string) => 'key' + href.replace(/[^a-z0-9]+/gi, '-');
